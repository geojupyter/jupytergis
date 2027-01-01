import {
  createLatestValidation,
  VALIDATION_DELAY,
} from '../shared/formbuilder/objectform/latestValidation';

describe('latest validation', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('debounces rapid changes and waits the full delay after the last', () => {
    const validate = jest.fn(async (_value: string) => {});
    const validation = createLatestValidation(validate);
    validation.schedule('first');
    jest.advanceTimersByTime(VALIDATION_DELAY - 1);
    validation.schedule('second');
    validation.schedule('last');
    jest.advanceTimersByTime(VALIDATION_DELAY - 1);
    expect(validate).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(validate).toHaveBeenCalledTimes(1);
    expect(validate).toHaveBeenCalledWith('last', expect.any(Function));
  });

  it.each([false, true])(
    'ignores old results even while the new validation is pending: %s',
    async (pending) => {
      let finish!: () => void;
      const slow = new Promise<void>((resolve) => (finish = resolve));
      const apply = jest.fn();
      const validation = createLatestValidation(
        async (value: string, isCurrent) => {
          if (value === 'old') {
            await slow;
          }
          if (isCurrent()) {
            apply(value);
          }
        },
      );
      const old = validation.run('old');
      validation.schedule('new');
      if (!pending) {
        jest.advanceTimersByTime(VALIDATION_DELAY);
      }
      finish();
      await old;
      expect(apply.mock.calls).toEqual(pending ? [] : [['new']]);
      jest.runAllTimers();
      expect(apply.mock.calls).toEqual([['new']]);
    },
  );

  it('cancels a pending timer', () => {
    const validate = jest.fn(async () => {});
    const validation = createLatestValidation(validate);
    validation.schedule('pending');
    validation.cancel();
    jest.runAllTimers();
    expect(validate).not.toHaveBeenCalled();
  });

  it('runs immediately and invalidates in-flight results on cancel', async () => {
    let isCurrent!: () => boolean;
    const validation = createLatestValidation(
      async (_value: string, current) => {
        isCurrent = current;
        await Promise.resolve();
        expect(current()).toBe(false);
      },
    );
    const running = validation.run('initial');
    expect(isCurrent()).toBe(true);
    validation.cancel();
    await running;
  });
});
