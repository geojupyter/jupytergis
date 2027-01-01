export const VALIDATION_DELAY = 400;

export function createLatestValidation<T>(
  validate: (value: T, isCurrent: () => boolean) => Promise<void>,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let version = 0;

  const cancel = () => {
    clearTimeout(timer);
    version++;
  };

  const run = (value: T) => {
    cancel();
    const request = version;
    return validate(value, () => request === version);
  };

  return {
    run,
    schedule(value: T) {
      cancel();
      timer = setTimeout(() => void run(value), VALIDATION_DELAY);
    },
    cancel,
  };
}
