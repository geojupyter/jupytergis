import { DisposableDelegate, DisposableSet } from '@lumino/disposable';
import type { ISignal, Slot } from '@lumino/signaling';

/** A set of signal connections owned by one component. */
export class SignalSubscriptions extends DisposableSet {
  /** Track a connection with the exact slot and receiver used by connect. */
  subscribe<Sender, Args>(
    signal: ISignal<Sender, Args>,
    slot: Slot<Sender, Args>,
    receiver?: unknown,
  ): void {
    // Do not reconnect after an asynchronous mount has unmounted.
    if (this.isDisposed || !signal.connect(slot, receiver)) {
      return;
    }
    this.add(new DisposableDelegate(() => signal.disconnect(slot, receiver)));
  }
}
