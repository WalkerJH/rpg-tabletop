export const clamp = (value: number, min: number, max: number) => {
  return Math.max(min, Math.min(max, value));
};

export const lerp = (current: number, goal: number, time: number) => {
  return current + (goal - current) * time;
};
