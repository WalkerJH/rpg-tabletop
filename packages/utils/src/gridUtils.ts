import { Point } from "pixi.js";
import { lerp } from "./mathUtils.js";

export const snapToSquareGrid = (position: Point, gridSize: number) => {
  const halfSize = gridSize / 2;
  return new Point(
    Math.round((position.x - halfSize) / gridSize) * gridSize + halfSize,
    Math.round((position.y - halfSize) / gridSize) * gridSize + halfSize,
  );
};

export const getDistance = (a: Point, b: Point) => {
  return Math.hypot(b.x - a.x, b.y - a.y);
};

export const moveTowardsPoint = (start: Point, end: Point, speed: number) => {
  const totalDistance = getDistance(start, end);
  const time = speed / totalDistance;
  return new Point(lerp(start.x, end.x, time), lerp(start.y, end.y, time));
};
