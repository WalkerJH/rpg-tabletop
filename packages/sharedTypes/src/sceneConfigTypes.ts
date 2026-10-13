export type GridType = "square" | "hexFlat" | "hexPointy";

export type GridConfig = {
  gridType: GridType;
  numRows: number;
  numCols: number;
  gridColor: string;
};
