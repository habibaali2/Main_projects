// =====================================
// Math Parser Utility
// =====================================
function parseFunction(expr) {
    let parsed = expr.toLowerCase().trim();

    // 1. Replace ^ with ** for exponentiation
    parsed = parsed.replace(/\^/g, '**');

    // 2. Handle implicit multiplication — insert * where needed:
    //    digit followed by x or (     e.g.  4x  →  4*x,   2(x+1) → 2*(x+1)
    parsed = parsed.replace(/(\d)(x|\()/g, '$1*$2');
    //    x or ) followed by digit or (  e.g.  x2  →  x*2,   )(  →  )*(
    parsed = parsed.replace(/(x|\))(\d|\()/g, '$1*$2');
    //    ) followed by x               e.g.  )x  →  )*x
    parsed = parsed.replace(/\)(x)/g, ')*$1');
    //    x followed by (               e.g.  x(  →  x*(
    parsed = parsed.replace(/x\(/g, 'x*(');

    // 3. Prefix standard math functions and constants with Math.
    const mathFunctions = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp', 'log', 'sqrt', 'abs'];
    mathFunctions.forEach(fn => {
        // Only replace if NOT already prefixed with Math.
        const regex = new RegExp('(?<!Math\\.)\\b' + fn + '\\b', 'g');
        parsed = parsed.replace(regex, 'Math.' + fn);
    });

    // Replace pi and e with their Math constants
    parsed = parsed.replace(/\bpi\b/g, 'Math.PI');
    // Replace standalone 'e' (not part of a word or already prefixed)
    parsed = parsed.replace(/(?<![a-z])e(?![a-z])/g, 'Math.E');

    try {
        const func = new Function('x', '"use strict"; return ' + parsed + ';');
        // Test it to validate expression
        const testResult = func(1);
        if (typeof testResult !== 'number' || isNaN(testResult) && !expr.includes('asin')) {
            // NaN from valid expressions like asin(2) is acceptable
        }
        return func;
    } catch (e) {
        throw new Error("Invalid mathematical expression: \"" + expr + "\". Tip: Use * for multiplication (e.g. 4*x or just 4x), ^ for powers.");
    }
}

// =====================================
// Root Finding Algorithms
// =====================================

function bisectionMethod(f, xl, xu, tol, maxIter) {
    let results = [];
    let xr = 0;
    let error = 100;
    let iter = 1;
    let xr_old = 0;

    if (f(xl) * f(xu) >= 0) {
        throw new Error("f(xl) and f(xu) must have opposite signs. No root guaranteed in this interval.");
    }

    while (iter <= maxIter && error > tol) {
        xr = (xl + xu) / 2;
        
        if (iter > 1) {
            error = Math.abs((xr - xr_old) / xr) * 100;
        }

        let f_xl = f(xl);
        let f_xu = f(xu);
        let f_xr = f(xr);

        results.push({
            iter: iter,
            xl: xl,
            xu: xu,
            xr: xr,
            f_xl: f_xl,
            f_xu: f_xu,
            f_xr: f_xr,
            error: iter === 1 ? '-' : error
        });

        let test = f_xl * f_xr;
        if (test < 0) {
            xu = xr;
        } else if (test > 0) {
            xl = xr;
        } else {
            error = 0;
        }

        xr_old = xr;
        iter++;
    }

    return { root: xr, error: error, iterations: results };
}

function falsePositionMethod(f, xl, xu, tol, maxIter) {
    let results = [];
    let xr = 0;
    let error = 100;
    let iter = 1;
    let xr_old = 0;

    if (f(xl) * f(xu) >= 0) {
        throw new Error("f(xl) and f(xu) must have opposite signs.");
    }

    while (iter <= maxIter && error > tol) {
        let f_xl = f(xl);
        let f_xu = f(xu);
        
        xr = xu - (f_xu * (xl - xu)) / (f_xl - f_xu);
        let f_xr = f(xr);

        if (iter > 1) {
            error = Math.abs((xr - xr_old) / xr) * 100;
        }

        results.push({
            iter: iter,
            xl: xl,
            xu: xu,
            xr: xr,
            f_xl: f_xl,
            f_xu: f_xu,
            f_xr: f_xr,
            error: iter === 1 ? '-' : error
        });

        let test = f_xl * f_xr;
        if (test < 0) {
            xu = xr;
        } else if (test > 0) {
            xl = xr;
        } else {
            error = 0;
        }

        xr_old = xr;
        iter++;
    }

    return { root: xr, error: error, iterations: results };
}

function fixedPointMethod(g, x0, tol, maxIter) {
    let results = [];
    let x_old = x0;
    let error = 100;
    let iter = 1;

    while (iter <= maxIter && error > tol) {
        let x_new = g(x_old);
        error = Math.abs((x_new - x_old) / x_new) * 100;

        results.push({
            iter: iter,
            x_old: x_old,
            x_new: x_new,
            error: error
        });

        if (!isFinite(x_new)) {
            throw new Error("Method diverged. The chosen g(x) might not converge for this starting point.");
        }

        x_old = x_new;
        iter++;
    }

    return { root: x_old, error: error, iterations: results };
}

function newtonMethod(f, df, x0, tol, maxIter) {
    let results = [];
    let x_old = x0;
    let error = 100;
    let iter = 1;

    while (iter <= maxIter && error > tol) {
        let f_x = f(x_old);
        let df_x = df(x_old);
        
        if (df_x === 0) {
            throw new Error("Derivative became zero. Method failed.");
        }

        let x_new = x_old - (f_x / df_x);
        error = Math.abs((x_new - x_old) / x_new) * 100;

        results.push({
            iter: iter,
            x_old: x_old,
            f_x: f_x,
            df_x: df_x,
            x_new: x_new,
            error: error
        });

        if (!isFinite(x_new)) {
            throw new Error("Method diverged.");
        }

        x_old = x_new;
        iter++;
    }

    return { root: x_old, error: error, iterations: results };
}

function secantMethod(f, xm1, x0, tol, maxIter) {
    let results = [];
    let x_prev = xm1;
    let x_curr = x0;
    let error = 100;
    let iter = 1;

    while (iter <= maxIter && error > tol) {
        let f_prev = f(x_prev);
        let f_curr = f(x_curr);

        if (f_prev - f_curr === 0) {
            throw new Error("Division by zero. Method failed.");
        }

        let x_next = x_curr - (f_curr * (x_prev - x_curr)) / (f_prev - f_curr);
        error = Math.abs((x_next - x_curr) / x_next) * 100;

        results.push({
            iter: iter,
            xm1: x_prev,
            x0: x_curr,
            f_xm1: f_prev,
            f_x0: f_curr,
            x_next: x_next,
            error: error
        });

        if (!isFinite(x_next)) {
            throw new Error("Method diverged.");
        }

        x_prev = x_curr;
        x_curr = x_next;
        iter++;
    }

    return { root: x_curr, error: error, iterations: results };
}

// =====================================
// UI and Event Handling
// =====================================

document.addEventListener('DOMContentLoaded', () => {
    // Tab Switching
    const tabs = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.method-panel');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active class
            tabs.forEach(t => t.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));

            // Add active class
            tab.classList.add('active');
            const target = document.getElementById(tab.getAttribute('data-target'));
            target.classList.add('active');
        });
    });

    // Helper: Display Results
    function displayResults(containerId, data, keys, renderFinal) {
        const resultsArea = document.getElementById(`${containerId}-results`);
        const tbody = document.querySelector(`#${containerId}-table tbody`);
        const finalDiv = document.getElementById(`${containerId}-final`);

        tbody.innerHTML = '';
        finalDiv.className = 'final-result';
        
        data.iterations.forEach(row => {
            const tr = document.createElement('tr');
            keys.forEach(key => {
                const td = document.createElement('td');
                let val = row[key];
                td.textContent = typeof val === 'number' ? val.toPrecision(6) : val;
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });

        finalDiv.innerHTML = renderFinal(data);
        resultsArea.style.display = 'block';
    }

    function displayError(containerId, message) {
        const resultsArea = document.getElementById(`${containerId}-results`);
        const tbody = document.querySelector(`#${containerId}-table tbody`);
        const finalDiv = document.getElementById(`${containerId}-final`);

        tbody.innerHTML = '';
        finalDiv.className = 'final-result error';
        finalDiv.innerHTML = `<strong>Error:</strong> ${message}`;
        resultsArea.style.display = 'block';
    }

    const defaultFinalRenderer = (data) => `
        <div class="result-item">
            <span>Approximate Root:</span>
            <span class="result-value">${data.root.toPrecision(6)}</span>
        </div>
        <div class="result-item">
            <span>Final Error:</span>
            <span class="result-value">${data.error.toPrecision(4)}%</span>
        </div>
        <div class="result-item">
            <span>Iterations:</span>
            <span class="result-value">${data.iterations.length}</span>
        </div>
    `;

    // 1. Bisection Event
    document.getElementById('bisection-form').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const f = parseFunction(document.getElementById('bi-fx').value);
            const xl = parseFloat(document.getElementById('bi-xl').value);
            const xu = parseFloat(document.getElementById('bi-xu').value);
            const tol = parseFloat(document.getElementById('bi-tol').value);
            const maxIter = parseInt(document.getElementById('bi-maxiter').value);

            const result = bisectionMethod(f, xl, xu, tol, maxIter);
            const keys = ['iter', 'xl', 'xu', 'xr', 'f_xl', 'f_xu', 'f_xr', 'error'];
            displayResults('bisection', result, keys, defaultFinalRenderer);
        } catch (err) {
            displayError('bisection', err.message);
        }
    });

    // 2. False Position Event
    document.getElementById('false-position-form').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const f = parseFunction(document.getElementById('fp-fx').value);
            const xl = parseFloat(document.getElementById('fp-xl').value);
            const xu = parseFloat(document.getElementById('fp-xu').value);
            const tol = parseFloat(document.getElementById('fp-tol').value);
            const maxIter = parseInt(document.getElementById('fp-maxiter').value);

            const result = falsePositionMethod(f, xl, xu, tol, maxIter);
            const keys = ['iter', 'xl', 'xu', 'xr', 'f_xl', 'f_xu', 'f_xr', 'error'];
            displayResults('false-position', result, keys, defaultFinalRenderer);
        } catch (err) {
            displayError('false-position', err.message);
        }
    });

    // 3. Fixed Point Event
    document.getElementById('fixed-point-form').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const g = parseFunction(document.getElementById('fpt-gx').value);
            const x0 = parseFloat(document.getElementById('fpt-x0').value);
            const tol = parseFloat(document.getElementById('fpt-tol').value);
            const maxIter = parseInt(document.getElementById('fpt-maxiter').value);

            const result = fixedPointMethod(g, x0, tol, maxIter);
            const keys = ['iter', 'x_old', 'x_new', 'error'];
            displayResults('fixed-point', result, keys, defaultFinalRenderer);
        } catch (err) {
            displayError('fixed-point', err.message);
        }
    });

    // 4. Newton Event
    document.getElementById('newton-form').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const f = parseFunction(document.getElementById('nt-fx').value);
            const df = parseFunction(document.getElementById('nt-dfx').value);
            const x0 = parseFloat(document.getElementById('nt-x0').value);
            const tol = parseFloat(document.getElementById('nt-tol').value);
            const maxIter = parseInt(document.getElementById('nt-maxiter').value);

            const result = newtonMethod(f, df, x0, tol, maxIter);
            const keys = ['iter', 'x_old', 'f_x', 'df_x', 'x_new', 'error'];
            displayResults('newton', result, keys, defaultFinalRenderer);
        } catch (err) {
            displayError('newton', err.message);
        }
    });

    // 5. Secant Event
    document.getElementById('secant-form').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const f = parseFunction(document.getElementById('sc-fx').value);
            const xm1 = parseFloat(document.getElementById('sc-xm1').value);
            const x0 = parseFloat(document.getElementById('sc-x0').value);
            const tol = parseFloat(document.getElementById('sc-tol').value);
            const maxIter = parseInt(document.getElementById('sc-maxiter').value);

            const result = secantMethod(f, xm1, x0, tol, maxIter);
            const keys = ['iter', 'xm1', 'x0', 'f_xm1', 'f_x0', 'x_next', 'error'];
            displayResults('secant', result, keys, defaultFinalRenderer);
        } catch (err) {
            displayError('secant', err.message);
        }
    });
});
