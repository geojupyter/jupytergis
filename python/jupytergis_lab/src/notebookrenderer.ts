import {
  IJupyterGISMapAdapterRegistry,
  JupyterGISOutputWidget,
  JupyterGISPanel,
  JupyterGISTracker,
  ToolbarWidget,
} from '@jupytergis/base';
import {
  DEFAULT_JGIS_DOCUMENT_CONTENT,
  IJGISExternalCommandRegistry,
  IJGISExternalCommandRegistryToken,
  IJupyterGISDoc,
  IJupyterGISDocTracker,
  JupyterGISModel,
  IJGISFormSchemaRegistry,
  IAnnotationModel,
  IJGISFormSchemaRegistryToken,
  IAnnotationToken,
} from '@jupytergis/schema';
import {
  JupyterFrontEnd,
  JupyterFrontEndPlugin,
} from '@jupyterlab/application';
import { showErrorMessage } from '@jupyterlab/apputils';
import { ConsolePanel } from '@jupyterlab/console';
import { PathExt } from '@jupyterlab/coreutils';
import { NotebookPanel } from '@jupyterlab/notebook';
import {
  IRenderMimeRegistry,
  IUrlResolverFactory,
} from '@jupyterlab/rendermime';
import { Contents, IDefaultDrive } from '@jupyterlab/services';
import { ISettingRegistry } from '@jupyterlab/settingregistry';
import { IStateDB } from '@jupyterlab/statedb';
import { Toolbar } from '@jupyterlab/ui-components';
import { CommandRegistry } from '@lumino/commands';
import { JSONObject } from '@lumino/coreutils';
import { MessageLoop } from '@lumino/messaging';
import { Panel, Widget } from '@lumino/widgets';
import {
  IJupyterYWidget,
  IJupyterYWidgetManager,
  JupyterYDoc,
  JupyterYModel,
} from 'yjs-widgets';

export const CLASS_NAME = 'jupytergis-notebook-widget';

export class YJupyterGISModel extends JupyterYModel {
  jupyterGISModel: JupyterGISModel;

  get awareness() {
    return this.jupyterGISModel?.sharedModel?.awareness;
  }

  /**
   * Handle a custom (non Y-protocol) message received over the widget comm.
   * Currently used by the Python API to request one-off map actions such as
   * zooming to a freshly added layer (`zoom_to=True`).
   */
  protected _onCustomMessage(_: unknown, data: JSONObject): void {
    if (data?.type === 'zoom-to' && typeof data.layerId === 'string') {
      this.jupyterGISModel?.centerOnPosition(data.layerId);
    }
  }

  dispose(): void {
    if (this.isDisposed) {
      return;
    }
    // Dispose the underlying collaborative model so its RTC provider is torn
    // down.
    this.jupyterGISModel?.dispose();
    super.dispose();
  }
}

export class YJupyterGISLuminoWidget extends Panel {
  constructor(options: IOptions) {
    super();
    const { model } = options;
    this.addClass(CLASS_NAME);

    this._buildWidget(options);

    // If the filepath was not set when building the widget, the toolbar is not built.
    // The widget has to be built again to include the toolbar.
    const onchange = (_: any, args: any) => {
      if (args.stateChange) {
        args.stateChange.forEach((change: any) => {
          if (change.name === 'path') {
            this._jgisWidget.dispose();
            this.layout?.removeWidget(this._jgisWidget);
            this._buildWidget(options);
          }
        });
      }
    };

    model.sharedModel.changed.connect(onchange);
  }

  get jgisWidget(): JupyterGISOutputWidget {
    return this._jgisWidget;
  }

  /**
   * Build the widget and add it to the panel.
   * @param options
   */
  private _buildWidget = (options: IOptions) => {
    const {
      commands,
      model,
      externalCommands,
      tracker,
      formSchemaRegistry,
      mapAdapterRegistry,
      state,
      annotationModel,
      rendermime,
      urlResolverFactory,
    } = options;
    const content = new JupyterGISPanel({
      model,
      commandRegistry: commands,
      formSchemaRegistry,
      mapAdapterRegistry,
      state,
      annotationModel,
      rendermime,
      urlResolverFactory,
    });
    let toolbar: Toolbar | undefined = undefined;
    if (model.filePath) {
      toolbar = new ToolbarWidget({
        commands,
        model,
        externalCommands: externalCommands?.getCommands() || [],
      });
    }
    this._jgisWidget = new JupyterGISOutputWidget({
      model,
      content,
      toolbar,
    });
    this.addWidget(this._jgisWidget);
    void tracker?.add(this._jgisWidget);
  };

  private _jgisWidget: JupyterGISOutputWidget;
}

interface IOptions {
  commands: CommandRegistry;
  model: JupyterGISModel;
  rendermime: IRenderMimeRegistry;
  urlResolverFactory?: IUrlResolverFactory;
  externalCommands?: IJGISExternalCommandRegistry;
  tracker?: JupyterGISTracker;
  formSchemaRegistry: IJGISFormSchemaRegistry;
  mapAdapterRegistry: IJupyterGISMapAdapterRegistry;
  state?: IStateDB;
  annotationModel?: IAnnotationModel;
}

export const notebookRendererPlugin: JupyterFrontEndPlugin<void> = {
  id: 'jupytergis:yjswidget-plugin',
  autoStart: true,
  requires: [
    IJGISFormSchemaRegistryToken,
    IRenderMimeRegistry,
    IJupyterGISMapAdapterRegistry,
  ],
  optional: [
    IJGISExternalCommandRegistryToken,
    IJupyterGISDocTracker,
    IJupyterYWidgetManager,
    IDefaultDrive,
    IStateDB,
    IAnnotationToken,
    ISettingRegistry,
    IUrlResolverFactory,
  ],
  activate: (
    app: JupyterFrontEnd,
    formSchemaRegistry: IJGISFormSchemaRegistry,
    rendermime: IRenderMimeRegistry,
    mapAdapterRegistry: IJupyterGISMapAdapterRegistry,
    externalCommandRegistry?: IJGISExternalCommandRegistry,
    jgisTracker?: JupyterGISTracker,
    yWidgetManager?: IJupyterYWidgetManager,
    drive?: Contents.IDrive,
    state?: IStateDB,
    annotationModel?: IAnnotationModel,
    settingRegistry?: ISettingRegistry,
    urlResolverFactory?: IUrlResolverFactory,
  ): void => {
    if (!yWidgetManager) {
      console.error('Missing IJupyterYWidgetManager token!');
      return;
    }

    class YJupyterGISModelFactory extends YJupyterGISModel {
      protected async initialize(commMetadata: {
        [key: string]: any;
      }): Promise<void> {
        const { path, format, contentType } = commMetadata;
        const fileFormat = format as Contents.FileFormat;

        if (!drive) {
          void showErrorMessage(
            'Error using the JupyterGIS Python API',
            'You cannot use the JupyterGIS Python API without a collaborative drive. You need to install a package providing collaboration features (e.g. jupyter-collaboration).',
          );
          throw new Error(
            'Failed to create the YDoc without a collaborative drive',
          );
        }

        // The path of the project is relative to the path of the notebook
        let currentWidgetPath = '';
        const currentWidget = app.shell.currentWidget;
        if (
          currentWidget instanceof NotebookPanel ||
          currentWidget instanceof ConsolePanel
        ) {
          currentWidgetPath = currentWidget.sessionContext.path;
        }

        let localPath = '';
        if (path) {
          localPath = PathExt.join(PathExt.dirname(currentWidgetPath), path);

          // If the file does not exist yet, create it
          try {
            await app.serviceManager.contents.get(localPath);
          } catch {
            await app.serviceManager.contents.save(localPath, {
              content: btoa(DEFAULT_JGIS_DOCUMENT_CONTENT),
              format: 'base64',
            });
          }
        } else {
          // If the user did not provide a path, do not create
          localPath = PathExt.join(
            PathExt.dirname(currentWidgetPath),
            'unsaved_project',
          );
        }

        const sharedFactory = app.serviceManager.contents.getSharedModelFactory(
          localPath,
          { contentProviderId: 'rtc' },
        );

        if (!sharedFactory) {
          throw new Error(
            'Cannot initialize JupyterGIS notebook renderer without a sharedModelFactory',
          );
        }

        const sharedModel = sharedFactory.createNew({
          path: localPath,
          format: fileFormat,
          contentType,
          collaborative: true,
        });
        this.jupyterGISModel = new JupyterGISModel({
          sharedModel: sharedModel as IJupyterGISDoc,
          settingRegistry,
        });

        this.jupyterGISModel.contentsManager = app.serviceManager.contents;
        this.jupyterGISModel.filePath = localPath;

        // Listen for one-off custom messages sent by the Python API over the
        // widget comm (e.g. `zoom_to=True` -> `{ type: 'zoom-to', layerId }`).
        // These are ephemeral actions, deliberately kept out of the shared doc.
        this.messageReceived.connect((sender, data) =>
          this._onCustomMessage(sender, data),
        );

        this.ydoc = this.jupyterGISModel.sharedModel.ydoc;
        this.sharedModel = new JupyterYDoc(commMetadata, this.ydoc);
      }
    }

    class YJupyterGISWidget implements IJupyterYWidget {
      constructor(yModel: YJupyterGISModel, node: HTMLElement) {
        this.yModel = yModel;
        this.node = node;
        const widget = new YJupyterGISLuminoWidget({
          commands: app.commands,
          model: yModel.jupyterGISModel,
          externalCommands: externalCommandRegistry,
          rendermime,
          urlResolverFactory,
          tracker: jgisTracker,
          annotationModel,
          state,
          formSchemaRegistry,
          mapAdapterRegistry,
        });
        this._jgisWidget = widget.jgisWidget;

        MessageLoop.sendMessage(widget, Widget.Msg.BeforeAttach);
        node.appendChild(widget.node);
        MessageLoop.sendMessage(widget, Widget.Msg.AfterAttach);
      }

      dispose(): void {
        // Dispose of the widget.
        this._jgisWidget.dispose();
      }

      readonly yModel: YJupyterGISModel;
      readonly node: HTMLElement;
      private _jgisWidget: JupyterGISOutputWidget;
    }

    yWidgetManager.registerWidget(
      '@jupytergis:widget',
      YJupyterGISModelFactory,
      YJupyterGISWidget,
    );
  },
};
