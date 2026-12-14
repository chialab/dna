import { expect, test } from 'vitest';
import { apps, isolate } from './benchmark.apps';

const SAMPLING = {
    time: 0,
    iterations: Number(import.meta.env.VITE_BENCH_SAMPLES ?? 15),
    warmupTime: 0,
    warmupIterations: 3,
};

const TIMEOUT = 600_000;

// 01 — create 1,000 rows
test('create rows (1k)', { timeout: TIMEOUT }, async ({ bench }) => {
    await bench.compare(
        ...apps.map((app) =>
            bench(
                app.name,
                {
                    beforeAll: () => {
                        isolate(app);
                    },
                    beforeEach: () => {
                        app.clear();
                    },
                    afterEach: () => {
                        expect(app.host.querySelectorAll('tbody > tr').length).toBe(1000);
                    },
                },
                () => {
                    app.run();
                }
            )
        ),
        SAMPLING
    );
});

// 02 — replace all 1,000 rows
test('replace all rows (1k)', { timeout: TIMEOUT }, async ({ bench }) => {
    await bench.compare(
        ...apps.map((app) =>
            bench(
                app.name,
                {
                    beforeAll: () => {
                        isolate(app);
                    },
                    beforeEach: () => {
                        app.run();
                    },
                    afterEach: () => {
                        expect(app.host.querySelectorAll('tbody > tr').length).toBe(1000);
                    },
                },
                () => {
                    app.run();
                }
            )
        ),
        SAMPLING
    );
});

// 03 — update every 10th row of 1,000
test('partial update (1k)', { timeout: TIMEOUT }, async ({ bench }) => {
    await bench.compare(
        ...apps.map((app) =>
            bench(
                app.name,
                {
                    beforeAll: () => {
                        isolate(app);
                    },
                    beforeEach: () => {
                        app.run();
                    },
                    afterEach: () => {
                        expect(app.host.querySelectorAll('tbody > tr').length).toBe(1000);
                    },
                },
                () => {
                    app.update();
                }
            )
        ),
        SAMPLING
    );
});

// 04 — select a row out of 1,000
test('select row (1k)', { timeout: TIMEOUT }, async ({ bench }) => {
    await bench.compare(
        ...apps.map((app) =>
            bench(
                app.name,
                {
                    beforeAll: () => {
                        isolate(app);
                    },
                    beforeEach: () => {
                        app.run();
                    },
                    afterEach: () => {
                        expect(app.host.querySelectorAll('tbody > tr').length).toBe(1000);
                        // an implementation that marked no row rendered nothing, and would
                        // be reported as a very fast one
                        expect(app.host.querySelectorAll('tbody > tr.danger').length).toBe(1);
                    },
                },
                () => {
                    app.selectRow();
                }
            )
        ),
        SAMPLING
    );
});

// 05 — swap two rows out of 1,000
test('swap rows (1k)', { timeout: TIMEOUT }, async ({ bench }) => {
    await bench.compare(
        ...apps.map((app) =>
            bench(
                app.name,
                {
                    beforeAll: () => {
                        isolate(app);
                    },
                    beforeEach: () => {
                        app.run();
                    },
                    afterEach: () => {
                        expect(app.host.querySelectorAll('tbody > tr').length).toBe(1000);
                    },
                },
                () => {
                    app.swapRows();
                }
            )
        ),
        SAMPLING
    );
});

// 06 — remove one row out of 1,000. The count it is checked against is what catches a
// `beforeEach` that stopped running: the second sample would start from 999 rows
test('remove row (1k)', { timeout: TIMEOUT }, async ({ bench }) => {
    await bench.compare(
        ...apps.map((app) =>
            bench(
                app.name,
                {
                    beforeAll: () => {
                        isolate(app);
                    },
                    beforeEach: () => {
                        app.run();
                    },
                    afterEach: () => {
                        expect(app.host.querySelectorAll('tbody > tr').length).toBe(999);
                    },
                },
                () => {
                    app.removeRow();
                }
            )
        ),
        SAMPLING
    );
});

// 07 — create 10,000 rows
test('create many rows (10k)', { timeout: TIMEOUT }, async ({ bench }) => {
    await bench.compare(
        ...apps.map((app) =>
            bench(
                app.name,
                {
                    beforeAll: () => {
                        isolate(app);
                    },
                    beforeEach: () => {
                        app.clear();
                    },
                    afterEach: () => {
                        expect(app.host.querySelectorAll('tbody > tr').length).toBe(10000);
                    },
                },
                () => {
                    app.runLots();
                }
            )
        ),
        SAMPLING
    );
});

// 08 — append 1,000 rows to a table of 10,000, the other operation whose count would
// catch a `beforeEach` that stopped running
test('append rows to large table (1k on 10k)', { timeout: TIMEOUT }, async ({ bench }) => {
    await bench.compare(
        ...apps.map((app) =>
            bench(
                app.name,
                {
                    beforeAll: () => {
                        isolate(app);
                    },
                    beforeEach: () => {
                        app.runLots();
                    },
                    afterEach: () => {
                        expect(app.host.querySelectorAll('tbody > tr').length).toBe(11000);
                    },
                },
                () => {
                    app.add();
                }
            )
        ),
        SAMPLING
    );
});

// 09 — clear a table of 1,000 rows
test('clear rows (1k)', { timeout: TIMEOUT }, async ({ bench }) => {
    await bench.compare(
        ...apps.map((app) =>
            bench(
                app.name,
                {
                    beforeAll: () => {
                        isolate(app);
                    },
                    beforeEach: () => {
                        app.run();
                    },
                    afterEach: () => {
                        expect(app.host.querySelectorAll('tbody > tr').length).toBe(0);
                    },
                },
                () => {
                    app.clear();
                }
            )
        ),
        SAMPLING
    );
});
