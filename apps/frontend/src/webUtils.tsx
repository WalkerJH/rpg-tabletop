const classes = (classNames: Array<string | false | undefined>) => {
  return classNames.reduce<string>(
    (acc, val) => (val ? `${acc} ${val}` : acc),
    "",
  );
};

const isTouchEvent = (e: MouseEvent | TouchEvent): e is TouchEvent =>
  "touches" in e;

export const WebUtils = {
  classes,
  isTouchEvent,
};
