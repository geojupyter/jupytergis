import { Signal } from '@lumino/signaling';

import { SignalSubscriptions } from '../utils/signalSubscriptions';

describe('SignalSubscriptions', () => {
  it('disconnects slots with and without a receiver when disposed', () => {
    const sender = {};
    const signal = new Signal<typeof sender, number>(sender);
    const subscriptions = new SignalSubscriptions();
    const receiver = {};
    const withReceiver = jest.fn();
    const withoutReceiver = jest.fn();
    subscriptions.subscribe(signal, withReceiver, receiver);
    subscriptions.subscribe(signal, withoutReceiver);

    signal.emit(1);
    expect(withReceiver).toHaveBeenCalledTimes(1);
    expect(withReceiver.mock.contexts[0]).toBe(receiver);
    expect(withoutReceiver).toHaveBeenCalledWith(sender, 1);

    subscriptions.dispose();
    subscriptions.dispose();
    signal.emit(2);
    expect(withReceiver).toHaveBeenCalledTimes(1);
    expect(withoutReceiver).toHaveBeenCalledTimes(1);
  });

  it('does not disconnect a connection it did not create', () => {
    const sender = {};
    const signal = new Signal<typeof sender, number>(sender);
    const subscriptions = new SignalSubscriptions();
    const existing = jest.fn();
    signal.connect(existing);
    subscriptions.subscribe(signal, existing);

    subscriptions.dispose();
    signal.emit(1);
    expect(existing).toHaveBeenCalledTimes(1);
    signal.disconnect(existing);
  });

  it('does not connect a late subscription after disposal', () => {
    const sender = {};
    const signal = new Signal<typeof sender, number>(sender);
    const subscriptions = new SignalSubscriptions();
    const slot = jest.fn();
    subscriptions.dispose();
    subscriptions.subscribe(signal, slot);

    signal.emit(1);
    expect(slot).not.toHaveBeenCalled();
  });
});
