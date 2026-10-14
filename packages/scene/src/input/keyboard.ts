export class Keyboard<const T extends string> {
  public controlsPressed: Record<T, boolean>;
  private readonly boundStartKeyPress: (event: KeyboardEvent) => void;
  private readonly boundStopKeyPress: (event: KeyboardEvent) => void;

  public constructor(private configuration: Record<T, string[]>) {
    this.controlsPressed = Object.fromEntries(
      Object.keys(configuration).map((key) => [key, false]),
    ) as Record<T, boolean>;

    this.boundStartKeyPress = this.startKeyPress.bind(this);
    this.boundStopKeyPress = this.stopKeyPress.bind(this);

    window.addEventListener("keydown", this.boundStartKeyPress);
    window.addEventListener("keyup", this.boundStopKeyPress);
  }

  private startKeyPress(event: KeyboardEvent): void {
    const controls = Object.keys(this.configuration) as T[];
    for (const control of controls) {
      if (this.configuration[control].includes(event.key)) {
        this.controlsPressed[control] = true;
        break;
      }
    }
  }

  private stopKeyPress(event: KeyboardEvent): void {
    const controls = Object.keys(this.configuration) as T[];
    for (const control of controls) {
      if (this.configuration[control].includes(event.key)) {
        this.controlsPressed[control] = false;
        break;
      }
    }
  }

  public check(controlName: T): boolean {
    return !!this.controlsPressed[controlName];
  }

  public cleanUp(): void {
    window.removeEventListener("keydown", this.boundStartKeyPress);
    window.removeEventListener("keyup", this.boundStopKeyPress);
  }
}
