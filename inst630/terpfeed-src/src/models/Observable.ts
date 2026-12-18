/* Base class for models. A model calls notify() after its data changes; controllers
   subscribe (through React's useSyncExternalStore) and the views re-render. */
export class Observable {
  private listeners = new Set<() => void>();
  private version = 0;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Changes on every notify(), so React knows the model has new data. */
  getVersion = (): number => this.version;

  /** Re-render everything showing this model, e.g. after the page is restored from the Back/Forward cache. */
  refresh(): void {
    this.notify();
  }

  protected notify(): void {
    this.version++;
    this.listeners.forEach((listener) => listener());
  }
}
