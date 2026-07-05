export class Keyboard {
  public controlsPressed: Record<string, boolean>;

  public constructor(private configuration: Record<string, string[]>) {
    this.controlsPressed = Object.fromEntries(
      Object.keys(configuration).map((key) => [key, false]),
    ) as Record<string, boolean>;

    window.addEventListener("keydown", this.startKeyPress);
    window.addEventListener("keyup", this.stopKeyPress);
  }

  private startKeyPress = (event: KeyboardEvent) => {
    const keyPressedEntry = Object.entries(this.configuration).find(
      ([_control, keyCodes]) => keyCodes.includes(event.key),
    );
    if (keyPressedEntry) {
      this.controlsPressed[keyPressedEntry[0]] = true;
    }
  };

  private stopKeyPress = (event: KeyboardEvent) => {
    const keyPressedEntry = Object.entries(this.configuration).find(
      ([_keyControl, keyCodes]) => keyCodes.includes(event.key),
    );
    if (keyPressedEntry) {
      this.controlsPressed[keyPressedEntry[0]] = false;
    }
  };

  public check(controlName: string) {
    return !!this.controlsPressed[controlName];
  }

  public cleanUp() {
    window.removeEventListener("keydown", this.startKeyPress);
    window.removeEventListener("keyup", this.stopKeyPress);
  }
}
