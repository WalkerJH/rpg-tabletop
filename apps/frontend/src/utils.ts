export const classes = (classNames: Array<string | false | undefined>) => {
  return classNames.reduce<string>(
    (acc, val) => (val ? `${acc} ${val}` : acc),
    "",
  );
};
