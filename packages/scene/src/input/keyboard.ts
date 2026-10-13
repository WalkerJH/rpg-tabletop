export class Keyboard<const T extends string> {
  public controlsPressed: Record<T, boolean>;

  public constructor(private configuration: Record<T, string[]>) {
    this.controlsPressed = Object.fromEntries(
      Object.keys(configuration).map((key) => [key, false]),
    ) as Record<T, boolean>;

    window.addEventListener("keydown", this.startKeyPress);
    window.addEventListener("keyup", this.stopKeyPress);
  }

  private startKeyPress = (event: KeyboardEvent) => {
    const controls = Object.keys(this.configuration) as T[];
    for (const control of controls) {
      if (this.configuration[control].includes(event.key)) {
        this.controlsPressed[control] = true;
        break;
      }
    }
  };

  private stopKeyPress = (event: KeyboardEvent) => {
    const controls = Object.keys(this.configuration) as T[];
    for (const control of controls) {
      if (this.configuration[control].includes(event.key)) {
        this.controlsPressed[control] = false;
        break;
      }
    }
  };

  public check(controlName: T) {
    return !!this.controlsPressed[controlName];
  }

  public cleanUp() {
    window.removeEventListener("keydown", this.startKeyPress);
    window.removeEventListener("keyup", this.stopKeyPress);
  }
}
