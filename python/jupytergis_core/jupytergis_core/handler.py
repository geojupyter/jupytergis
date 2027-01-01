import asyncio
import json
import logging
import os
import queue
import subprocess
import threading
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any
from urllib.parse import urlparse

import tornado
from jupyter_server.base.handlers import APIHandler
from jupyter_server.utils import url_path_join
from tornado.httpclient import AsyncHTTPClient, HTTPRequest, HTTPResponse

from .postgis import get_postgis_url
from .processing import (
    ALLOWED_OPERATIONS,
    ProcessingCancelledError,
    gdal_available,
    run_gdal,
    run_gdal_url,
    run_gdal_url_with_cutline,
)


@dataclass
class ProxyConfig:
    """Configuration for the proxy handler."""

    default_timeout: int
    max_redirects: int
    max_body_size: int
    rate_limit_requests: int
    rate_limit_window: int
    cors_origin: str
    exempt_domains: str | set[str]


def load_config() -> ProxyConfig:
    """Load configuration from environment variables with defaults."""
    return ProxyConfig(
        default_timeout=int(os.environ.get("JGIS_TIMEOUT", "30")),
        max_redirects=int(os.environ.get("JGIS_MAX_REDIRECTS", "3")),
        max_body_size=int(os.environ.get("JGIS_MAX_BODY_SIZE", str(10 * 1024 * 1024))),
        rate_limit_requests=int(os.environ.get("JGIS_RATE_LIMIT_REQUESTS", "100")),
        rate_limit_window=int(os.environ.get("JGIS_RATE_LIMIT_WINDOW", "60")),
        cors_origin=os.environ.get("JGIS_CORS_ORIGIN", "*"),
        exempt_domains=os.environ.get(
            "JGIS_EXEMPT_DOMAINS",
            {
                "https://geodes.cnes.fr",
                "https://gdh-portal-prod.cnes.fr",
                "https://geodes-portal.cnes.fr/api/stac/",
            },
        ),
    )


# Configure logging
logger = logging.getLogger(__name__)

# How long a processing stream may go quiet before we send an SSE comment
# frame to keep the connection (and any proxy in between) alive.
_SSE_KEEPALIVE_SECONDS = 15


class ProxyError(Exception):
    """Base exception for proxy-related errors."""


class ValidationError(ProxyError):
    """Raised when request validation fails."""


class RateLimitError(ProxyError):
    """Raised when rate limit is exceeded."""


class ProxyHandler(APIHandler):
    """Secure proxy handler with enhanced validation and async processing."""

    def initialize(self) -> None:
        """Initialize the handler with configuration and HTTP client."""
        self.proxy_config = load_config()
        self._request_timestamps: list[float] = []
        self.http_client = AsyncHTTPClient(
            defaults={
                "connect_timeout": self.proxy_config.default_timeout,
                "request_timeout": self.proxy_config.default_timeout,
                "max_redirects": self.proxy_config.max_redirects,
                "max_body_size": self.proxy_config.max_body_size,
            },
        )

    def _check_rate_limit(self) -> None:
        """Check if the current request exceeds rate limits.

        Raises:
            RateLimitError: If rate limit is exceeded

        """
        current_time = time.time()
        window_start = current_time - self.proxy_config.rate_limit_window

        # Remove old timestamps
        self._request_timestamps = [
            ts for ts in self._request_timestamps if ts > window_start
        ]

        if len(self._request_timestamps) >= self.proxy_config.rate_limit_requests:
            raise RateLimitError("Rate limit exceeded")

        self._request_timestamps.append(current_time)

    @tornado.web.authenticated
    async def get(self) -> None:
        """Process GET requests with validation and error handling."""
        await self._handle_request("GET")

    @tornado.web.authenticated
    async def post(self) -> None:
        """Process POST requests with validation and error handling."""
        await self._handle_request("POST")

    @tornado.web.authenticated
    async def put(self) -> None:
        """Process PUT requests with validation and error handling."""
        await self._handle_request("PUT")

    def _parse_headers(self) -> dict[str, str]:
        """Parse and validate optional forwarded headers from the request.

        The caller may pass a JSON-encoded object via the ``headers`` query
        parameter.  Only string keys and values are accepted; any other shape
        raises a ValidationError.

        Returns:
            A (possibly empty) dict of header name → value pairs.

        Raises:
            ValidationError: If the ``headers`` parameter is present but
                cannot be decoded or is not a flat string→string mapping.

        """
        raw = self.get_argument("headers", None)
        if raw is None:
            return {}
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ValidationError("Invalid JSON in 'headers' parameter") from exc
        if not isinstance(parsed, dict) or not all(
            isinstance(k, str) and isinstance(v, str) for k, v in parsed.items()
        ):
            raise ValidationError(
                "'headers' must be a flat JSON object with string keys and values",
            )
        # Block headers that could interfere with the proxy itself.
        blocked = {"host", "content-length", "transfer-encoding", "connection"}
        return {k: v for k, v in parsed.items() if k.lower() not in blocked}

    async def _handle_request(self, method: str) -> None:
        """Central request handling method.

        Args:
            method: The HTTP method to use (GET or POST)

        Raises:
            tornado.web.HTTPError: If the request fails validation or processing

        """
        try:
            # Check rate limit
            self._check_rate_limit()

            # Validate and parse input
            url = self._validate_url(self.get_argument("url"))
            body = await self._validate_body(method)
            extra_headers = self._parse_headers()

            logger.info("Proxying %s request to: %s", method, url)

            # Make async HTTP request
            response = await self._make_request(url, method, body, extra_headers)

            # Forward response
            self.set_status(response.code)
            self._set_response_headers(response)
            self.finish(response.body)

        except RateLimitError as e:
            logger.warning("Rate limit exceeded: %s", e)
            self.set_status(429)
            self.finish(
                json.dumps(
                    {
                        "error": "Rate limit exceeded",
                        "code": "rate_limit_error",
                        "message": str(e),
                    },
                ),
            )

        except ValidationError as e:
            logger.warning("Validation error: %s", e)
            self.set_status(400)
            self.finish(
                json.dumps(
                    {
                        "error": "Validation error",
                        "code": "validation_error",
                        "message": str(e),
                    },
                ),
            )

        except tornado.web.HTTPError as e:
            logger.warning("Client error: %s", e)
            raise

        except Exception as e:
            logger.exception("Proxy request failed")
            self._handle_error_response(e)

    def _validate_url(self, url: str) -> str:
        """Validate and sanitize target URL.

        Args:
            url: The URL to validate

        Returns:
            The validated URL

        Raises:
            ValidationError: If the URL is invalid

        """
        parsed = urlparse(url)

        if parsed.scheme not in ("http", "https"):
            raise ValidationError("Invalid protocol")

        return url

    async def _validate_body(self, method: str) -> str | None:
        """Validate and prepare request body.

        Args:
            method: The HTTP method being used

        Returns:
            The validated and prepared request body, or None for GET requests

        Raises:
            ValidationError: If the body is invalid

        """
        if method == "POST":
            content_type = self.request.headers.get("Content-Type", "")
            if content_type.startswith("application/x-www-form-urlencoded"):
                if len(self.request.body) > self.proxy_config.max_body_size:
                    raise ValidationError("Request body too large")
                return self.request.body.decode("utf-8")

            try:
                body = self.get_json_body()
                if not body or not isinstance(body, dict):
                    raise ValidationError("Invalid JSON body")

                # Validate body size
                body_str = json.dumps(body)
                if len(body_str.encode("utf-8")) > self.proxy_config.max_body_size:
                    raise ValidationError("Request body too large")

                return body_str
            except json.JSONDecodeError as e:
                raise ValidationError("Malformed JSON payload") from e

        return None

    async def _make_request(
        self,
        url: str,
        method: str,
        body: str | None = None,
        extra_headers: dict[str, str] | None = None,
    ) -> HTTPResponse:
        """Execute proxy request with safety controls.

        Args:
            url: The target URL
            method: The HTTP method to use
            body: Optional request body
            extra_headers: Optional headers to forward to the upstream server
                (e.g. Authorization, X-API-Key).

        Returns:
            The HTTP response

        Raises:
            tornado.web.HTTPError: If the request fails

        """
        try:
            parsed_url = urlparse(url)
            host = parsed_url.netloc.split(":")[0]  # Remove port if present

            # Disable SSL verification for exempt domains
            validate_cert = host not in self.proxy_config.exempt_domains
            logger.info("validate_cert: %s", validate_cert)

            # The Jupyter cookies and token must never reach the upstream server.
            forwarded = ["Content-Type", "Range"]
            if not self.token_authenticated:
                forwarded.append("Authorization")

            headers: dict[str, str] = {}
            for header in forwarded:
                value = self.request.headers.get(header)
                if value is not None:
                    headers[header] = value

            request = HTTPRequest(
                url=url,
                method=method,
                body=None if self.request.method == "GET" else self.request.body,
                headers=headers or None,
                validate_cert=validate_cert,
                allow_nonstandard_methods=False,
                decompress_response=True,
                follow_redirects=False,
            )

            return await self.http_client.fetch(request, raise_error=False)

        except tornado.httpclient.HTTPClientError as e:
            logger.error("Upstream error: %d %s", e.code, e.message)
            raise tornado.web.HTTPError(e.code, "Upstream service error") from e

        except tornado.httpclient.HTTPError as e:
            logger.error("Network error: %s", str(e))
            raise tornado.web.HTTPError(503, "Service unavailable") from e

    def _set_response_headers(self, response: HTTPResponse) -> None:
        """Set secure CORS and content headers.

        Args:
            response: The HTTP response to get headers from

        """
        self.set_header("Access-Control-Allow-Origin", self.proxy_config.cors_origin)
        self.set_header("Access-Control-Allow-Methods", "GET, POST")
        self.set_header(
            "Access-Control-Allow-Headers",
            "Content-Type, Authorization, X-Requested-With",
        )
        self.set_header("Content-Security-Policy", "default-src 'none'")
        self.set_header(
            "Content-Type",
            response.headers.get("Content-Type", "application/json"),
        )
        # openEO returns the id of a created job or service in a header, not
        # in the body, and the client reads it from there.
        for header in ("OpenEO-Identifier", "Location"):
            value = response.headers.get(header)
            if value is not None:
                self.set_header(header, value)

    def _handle_error_response(self, error: Exception) -> None:
        """Standardized error response handling.

        Args:
            error: The exception that occurred

        """
        self.set_status(500)
        self.finish(
            json.dumps(
                {
                    "error": "Internal server error",
                    "code": "internal_error",
                    "message": str(error),
                },
            ),
        )


class ProcessingHandler(APIHandler):
    """Handler for server-side GDAL processing operations.

    GET  — returns whether server-side GDAL is available.
    POST — runs a GDAL CLI operation and returns the result.
    """

    @tornado.web.authenticated
    async def get(self):
        """Return GDAL availability status."""
        available = gdal_available()
        version = None
        if available:
            try:
                result = await tornado.ioloop.IOLoop.current().run_in_executor(
                    None,
                    lambda: subprocess.run(
                        ["ogr2ogr", "--version"],
                        capture_output=True,
                        text=True,
                        timeout=5,
                        check=False,
                    ),
                )
                version = result.stdout.strip()
            except (subprocess.SubprocessError, OSError) as e:
                logger.warning("Failed to read GDAL version: %s", e)

        self.finish(json.dumps({"available": available, "version": version}))

    @tornado.web.authenticated
    async def post(self):
        """Run a GDAL processing operation.

        Expected JSON body:
        {
            "operation": "ogr2ogr" | "gdal_rasterize" | ...,
            "options": ["-f", "GeoJSON", "-dialect", "SQLITE", "-sql", "...", "{outputName}"],
            "geojson": "<geojson string>",
            "outputName": "output.geojson"
        }

        Returns:
        {
            "result": "<output content>",
            "format": "text" | "base64"
        }

        """
        try:
            body = json.loads(self.request.body)
        except json.JSONDecodeError:
            self.set_status(400)
            self.finish(json.dumps({"error": "Invalid JSON body"}))
            return

        operation = body.get("operation")
        options = body.get("options", [])
        geojson = body.get("geojson")
        url = body.get("url")
        cutline_geojson = body.get("cutlineGeojson")
        output_name = body.get("outputName", "output.geojson")

        if operation not in ALLOWED_OPERATIONS:
            self.set_status(400)
            self.finish(
                json.dumps(
                    {
                        "error": f"Unsupported operation: {operation}. "
                        f"Allowed: {sorted(ALLOWED_OPERATIONS)}",
                    },
                ),
            )
            return

        if geojson and url:
            self.set_status(400)
            self.finish(
                json.dumps({"error": "Provide either 'geojson' or 'url', not both"}),
            )
            return

        if not geojson and not url:
            self.set_status(400)
            self.finish(json.dumps({"error": "Missing 'geojson' or 'url' field"}))
            return

        if url is not None and not isinstance(url, str):
            self.set_status(400)
            self.finish(json.dumps({"error": "'url' must be a string"}))
            return

        if cutline_geojson is not None and not isinstance(cutline_geojson, str):
            self.set_status(400)
            self.finish(
                json.dumps({"error": "'cutlineGeojson' must be a string"}),
            )
            return

        # A cutline only makes sense alongside a raster URL (gdalwarp -cutline).
        if cutline_geojson and not url:
            self.set_status(400)
            self.finish(
                json.dumps(
                    {"error": "'cutlineGeojson' requires a raster 'url'"},
                ),
            )
            return

        if not gdal_available():
            self.set_status(503)
            self.finish(
                json.dumps({"error": "GDAL CLI tools are not installed on the server"}),
            )
            return

        if not isinstance(options, list) or not all(
            isinstance(o, str) for o in options
        ):
            self.set_status(400)
            self.finish(json.dumps({"error": "'options' must be a list of strings"}))
            return

        # Single entry point for the three GDAL variants. The optional
        # `progress_callback` and `cancel_event` are forwarded to the worker so
        # progress can be streamed back to the client and the run cancelled.
        def do_run(progress_callback=None, cancel_event=None):
            if url and cutline_geojson:
                return run_gdal_url_with_cutline(
                    operation,
                    options,
                    url,
                    cutline_geojson,
                    output_name,
                    progress_callback=progress_callback,
                    cancel_event=cancel_event,
                )
            if url:
                return run_gdal_url(
                    operation,
                    options,
                    url,
                    output_name,
                    progress_callback=progress_callback,
                    cancel_event=cancel_event,
                )
            return run_gdal(
                operation,
                options,
                geojson,
                output_name,
                progress_callback=progress_callback,
                cancel_event=cancel_event,
            )

        # When the client opts in via Accept: text/event-stream, stream
        # incremental progress as Server-Sent Events and finish with the result.
        accept = self.request.headers.get("Accept") or ""
        if "text/event-stream" in accept:
            await self._stream_processing(operation, do_run)
            return

        try:
            (
                result_content,
                result_format,
            ) = await tornado.ioloop.IOLoop.current().run_in_executor(
                None,
                lambda: do_run(None),
            )
        except subprocess.TimeoutExpired:
            self.set_status(504)
            self.finish(json.dumps({"error": "GDAL operation timed out"}))
            return
        except subprocess.CalledProcessError as e:
            logger.error("GDAL %s failed: %s", operation, e.stderr)
            self.set_status(500)
            self.finish(json.dumps({"error": f"GDAL error: {e.stderr.strip()}"}))
            return
        except Exception as e:
            logger.exception("Processing error")
            self.set_status(500)
            self.finish(json.dumps({"error": str(e)}))
            return

        self.finish(json.dumps({"result": result_content, "format": result_format}))

    async def _stream_processing(
        self,
        operation: str,
        do_run: Callable[..., tuple[str, str]],
    ) -> None:
        """Run a GDAL operation, streaming progress as Server-Sent Events.

        Each SSE frame carries a JSON payload:
          - ``{"progress": <int 0-100>}`` — incremental progress updates,
          - ``{"result": <str>, "format": "text"|"base64"}`` — final output,
          - ``{"error": <str>}`` — failure (status is already 200, so errors
            are surfaced in-band rather than via an HTTP status code).

        If the client disconnects, ``on_connection_close`` sets ``_cancel_event``
        and the worker kills the GDAL subprocess.
        """
        self.set_header("Content-Type", "text/event-stream")
        self.set_header("Cache-Control", "no-cache")
        # Disable proxy buffering (e.g. nginx) so frames flush immediately.
        self.set_header("X-Accel-Buffering", "no")

        loop = tornado.ioloop.IOLoop.current()
        progress_queue: queue.Queue[float] = queue.Queue()

        # Set by on_connection_close (client went away) to abort the GDAL run.
        cancel_event = threading.Event()
        self._cancel_event = cancel_event

        def progress_callback(fraction: float) -> None:
            # Invoked from the executor thread; the queue is the thread-safe
            # hand-off back to this coroutine running on the IOLoop.
            progress_queue.put(fraction)

        future = loop.run_in_executor(
            None,
            lambda: do_run(progress_callback, cancel_event),
        )

        async def send(payload: dict) -> None:
            self.write(f"data: {json.dumps(payload)}\n\n")
            await self.flush()

        async def keepalive() -> None:
            # An SSE comment frame: ignored by the client, but it keeps the
            # connection warm. GDAL can work for minutes before its meter
            # ticks (opening a remote source, building overviews), and an idle
            # proxy in between would otherwise drop us.
            self.write(": keepalive\n\n")
            await self.flush()

        last_pct = -1
        last_sent = time.monotonic()

        def drain() -> int:
            nonlocal last_pct
            pct = last_pct
            try:
                while True:
                    pct = int(progress_queue.get_nowait() * 100)
            except queue.Empty:
                pass
            return pct

        while not future.done():
            pct = drain()
            if pct != last_pct:
                last_pct = pct
                await send({"progress": pct})
                last_sent = time.monotonic()
            elif time.monotonic() - last_sent >= _SSE_KEEPALIVE_SECONDS:
                await keepalive()
                last_sent = time.monotonic()
            await asyncio.sleep(0.1)

        # Flush any progress emitted between the last poll and completion.
        pct = drain()
        if pct != last_pct:
            last_pct = pct
            await send({"progress": pct})

        try:
            result_content, result_format = future.result()
        except ProcessingCancelledError:
            # The client disconnected and the subprocess was killed; the
            # connection is already gone, so there's nothing to send.
            logger.info("Processing cancelled by client: %s", operation)
            return
        except subprocess.TimeoutExpired:
            await send({"error": "GDAL operation timed out"})
            self.finish()
            return
        except subprocess.CalledProcessError as e:
            logger.error("GDAL %s failed: %s", operation, e.stderr)
            await send({"error": f"GDAL error: {e.stderr.strip()}"})
            self.finish()
            return
        except Exception as e:
            logger.exception("Processing error")
            await send({"error": str(e)})
            self.finish()
            return

        await send({"result": result_content, "format": result_format})
        self.finish()

    def on_connection_close(self) -> None:
        """Abort an in-flight streaming run when the client disconnects."""
        super().on_connection_close()
        cancel_event = getattr(self, "_cancel_event", None)
        if cancel_event is not None:
            cancel_event.set()


def get_tipg_url() -> str | None:
    """Return tipg base URL from env (if set), without trailing slash."""
    url = os.environ.get("JGIS_TIPG_URL")
    if url is None:
        return None
    url = url.strip().rstrip("/")
    return url or None


async def refresh_tipg_catalog() -> bool:
    """Ask tipg to re-scan PostGIS for collections (new jgis_store_* tables).

    Requires tipg started with TIPG_DEBUG=true so ``GET /refresh`` exists.
    Returns True on success; False if tipg is unset, unreachable, or refresh
    is disabled (fold still succeeds — catalog may catch up via TTL).
    """
    tipg_base = get_tipg_url()
    if not tipg_base:
        return False

    client = AsyncHTTPClient()
    try:
        response = await client.fetch(
            HTTPRequest(
                url=f"{tipg_base}/refresh",
                method="GET",
                request_timeout=60,
            ),
            raise_error=False,
        )
    except Exception:
        logger.exception("tipg catalog refresh request failed")
        return False

    if response.code >= 400:
        logger.warning(
            "tipg catalog refresh returned %s (enable TIPG_DEBUG=true for /refresh)",
            response.code,
        )
        return False

    return True


class TipgTilesHandler(APIHandler):
    """Authenticated reverse proxy to tipg for collaborative baseline tiles.

    Maps ``/jupytergis_core/tipg-featurestore-tiles/<path>`` -> ``$JGIS_TIPG_URL/<path>``.
    """

    _FORWARD_RESPONSE_HEADERS = (
        "content-type",
        "cache-control",
        "etag",
        "last-modified",
    )

    def initialize(self) -> None:
        self.http_client = AsyncHTTPClient(
            defaults={
                "connect_timeout": 30,
                "request_timeout": 60,
                "max_body_size": 50 * 1024 * 1024,
            },
        )

    @tornado.web.authenticated
    async def get(self, path: str = "") -> None:
        await self._proxy(path)

    @tornado.web.authenticated
    async def head(self, path: str = "") -> None:
        await self._proxy(path, method="HEAD")

    async def _proxy(self, path: str, method: str = "GET") -> None:
        tipg_base = get_tipg_url()
        if not tipg_base:
            self.set_status(503)
            self.set_header("Content-Type", "application/json")
            self.finish(
                json.dumps(
                    {
                        "error": "tipg is not configured on this server",
                        "hint": "Set JGIS_TIPG_URL in server environment",
                    },
                ),
            )
            return

        # Reject path traversal; tipg paths are collection/tile URLs only.
        if ".." in path.split("/"):
            self.set_status(400)
            self.set_header("Content-Type", "application/json")
            self.finish(json.dumps({"error": "Invalid path"}))
            return

        target = f"{tipg_base}/{path.lstrip('/')}"
        if self.request.query:
            target = f"{target}?{self.request.query}"

        try:
            response = await self.http_client.fetch(
                HTTPRequest(
                    url=target,
                    method=method,
                    headers={"Accept": self.request.headers.get("Accept", "*/*")},
                    follow_redirects=False,
                    decompress_response=True,
                ),
                raise_error=False,
            )
        except Exception:
            logger.exception("tipg proxy request failed: %s", target)
            self.set_status(502)
            self.set_header("Content-Type", "application/json")
            self.finish(json.dumps({"error": "Failed to reach tipg"}))
            return

        self.set_status(response.code)
        for name in self._FORWARD_RESPONSE_HEADERS:
            value = response.headers.get(name)
            if value:
                self.set_header(name, value)
        if method == "HEAD":
            self.finish()
        else:
            self.finish(response.body)


class FeatureStoreCheckHandler(APIHandler):
    """Return whether PostGIS and tipg are configured for feature stores."""

    @tornado.web.authenticated
    def post(self):
        available = bool(get_postgis_url() and get_tipg_url())
        self.finish(json.dumps({"available": available}))


def setup_handlers(web_app: Any) -> None:
    """Register handlers with configuration validation.

    Args:
        web_app: The Jupyter web application instance

    """
    host_pattern = ".*$"
    base_url = web_app.settings["base_url"]

    # Configure proxy route
    proxy_route = url_path_join(base_url, "jupytergis_core", "proxy")

    # Configure processing route
    processing_route = url_path_join(base_url, "jupytergis_core", "processing")
    tiles_route = url_path_join(
        base_url,
        "jupytergis_core",
        "tipg-featurestore-tiles",
        r"(.*)",
    )
    feature_store_check_route = url_path_join(
        base_url,
        "jupytergis_core",
        "feature-store-check",
    )

    handlers = [
        (proxy_route, ProxyHandler),
        (processing_route, ProcessingHandler),
        (tiles_route, TipgTilesHandler),
        (feature_store_check_route, FeatureStoreCheckHandler),
    ]

    # Add feature flags
    web_app.settings.setdefault("page_config_data", {})
    if os.environ.get("JGIS_EXPOSE_MAPS", False):
        web_app.settings["page_config_data"]["jgis_expose_maps"] = True

    web_app.add_handlers(host_pattern, handlers)
    logger.info("JupyterGIS proxy endpoint initialized at: %s", proxy_route)
    logger.info("JupyterGIS processing endpoint initialized at: %s", processing_route)
    logger.info("JupyterGIS tipg tiles proxy initialized at: %s", tiles_route)
    logger.info(
        "JupyterGIS feature store check initialized at: %s",
        feature_store_check_route,
    )
