export const poll = async ({ fn, validate, interval = 3000, maxAttempts = 20 }) => {
  let attempts = 0;
  while (attempts < maxAttempts) {
    const result = await fn();
    if (validate(result)) {
      return result;
    }
    attempts += 1;
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
  throw new Error('Polling timed out');
};
