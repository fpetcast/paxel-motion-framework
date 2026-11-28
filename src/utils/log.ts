const warn = (...args: unknown[]): void => {
  console.warn(...args);
};

const error = (...args: unknown[]): void => {
  console.error(...args);
};

export { warn, error };
