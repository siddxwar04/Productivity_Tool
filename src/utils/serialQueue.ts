/** Runs async jobs one at a time in call order, so a quick cancel can't overtake its schedule. */
export function createSerialQueue(): (job: () => Promise<void>) => Promise<void> {
  let tail: Promise<void> = Promise.resolve();
  return (job) => {
    tail = tail.then(job, job);
    return tail;
  };
}
