// =====================================
// Chapter 3: Unconstrained Optimization
// =====================================

// Parse Multivariable function (x, y)
function parseFunctionXY(expr) {
    let parsed = expr.toLowerCase().trim();
    // Replace x^y with Math.pow(x, y) or **
    parsed = parsed.replace(/\^/g, '**');
    
    // implicit multiplication for x and y
    parsed = parsed.replace(/(\d)(x|y|\()/g, '$1*$2');
    parsed = parsed.replace(/(x|y|\))(\d|\()/g, '$1*$2');
    parsed = parsed.replace(/\)(x|y)/g, ')*$1');
    parsed = parsed.replace(/(x|y)\(/g, '$1*(');
    
    const mathFunctions = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp', 'log', 'sqrt', 'abs'];
    mathFunctions.forEach(fn => {
        const regex = new RegExp('(?<!Math\\.)\\b' + fn + '\\b', 'g');
        parsed = parsed.replace(regex, 'Math.' + fn);
    });
    parsed = parsed.replace(/\bpi\b/g, 'Math.PI');
    // Ensure we don't accidentally replace the 'e' in existing Math.E or Math.exp
    parsed = parsed.replace(/(?<![a-zA-Z])e(?![a-zA-Z])/g, 'Math.E');
    
    try {
        const func = new Function('x', 'y', '"use strict"; return ' + parsed + ';');
        func(1, 1);
        return func;
    } catch (e) {
        throw new Error("Invalid mathematical expression: \"" + expr + "\"");
    }
}

// Numerical Differentiation
function computeGradient(f, x, y, h = 1e-5) {
    if (h === 0) h = 1e-5;
    let df_dx = (f(x + h, y) - f(x - h, y)) / (2 * h);
    let df_dy = (f(x, y + h) - f(x, y - h)) / (2 * h);
    return [df_dx, df_dy];
}

function computeHessian(f, x, y, h = 1e-4) {
    if (h === 0) h = 1e-4;
    let f_xy = f(x, y);
    let d2f_dx2 = (f(x + h, y) - 2 * f_xy + f(x - h, y)) / (h * h);
    let d2f_dy2 = (f(x, y + h) - 2 * f_xy + f(x, y - h)) / (h * h);
    let d2f_dxdy = (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / (4 * h * h);
    return [[d2f_dx2, d2f_dxdy], [d2f_dxdy, d2f_dy2]];
}

// Algorithms
function goldenSectionSearch(f, xl, xu, type, maxIter) {
    const phi = (Math.sqrt(5) - 1) / 2; // ~0.61803
    let results = [];
    let d = phi * (xu - xl);
    let x1 = xl + d;
    let x2 = xu - d;
    
    let iter = 1;
    let error = 100;
    
    while (iter <= maxIter) {
        let f1 = f(x1);
        let f2 = f(x2);
        let f_xl = f(xl);
        let f_xu = f(xu);
        
        results.push({
            iter, xl, f_xl, x2, f2, x1, f1, xu, f_xu, d
        });
        
        let condition = type === 'max' ? (f2 > f1) : (f2 < f1);
        
        let x_opt;
        if (condition) {
            x_opt = x2;
            xu = x1;
            x1 = x2;
            d = phi * (xu - xl);
            x2 = xu - d;
        } else {
            x_opt = x1;
            xl = x2;
            x2 = x1;
            d = phi * (xu - xl);
            x1 = xl + d;
        }
        
        error = (1 - phi) * Math.abs((xu - xl) / x_opt) * 100;
        
        iter++;
    }
    
    let final_x = type === 'max' ? (f(x1) > f(x2) ? x1 : x2) : (f(x1) < f(x2) ? x1 : x2);
    // Use the middle of the final interval for better accuracy
    final_x = (xl + xu) / 2;
    return { root: final_x, min_val: f(final_x), error: error, iterations: results };
}

function gradientDescent(f, x0, y0, alpha, tol, maxIter) {
    let results = [];
    let x = x0, y = y0;
    let iter = 1;
    let error = 100;
    
    while (iter <= maxIter && error > tol) {
        let grad = computeGradient(f, x, y);
        let grad_x = grad[0];
        let grad_y = grad[1];
        
        let x_new = x - alpha * grad_x;
        let y_new = y - alpha * grad_y;
        
        error = Math.sqrt(Math.pow(x_new - x, 2) + Math.pow(y_new - y, 2));
        
        results.push({
            iter, x, y, grad_x, grad_y, f_val: f(x, y), error: iter === 1 ? '-' : error
        });
        
        x = x_new;
        y = y_new;
        iter++;
    }
    return { x: x, y: y, min_val: f(x, y), error: error, iterations: results };
}

function analyzeHessian(f, x, y) {
    let grad = computeGradient(f, x, y);
    let H = computeHessian(f, x, y);
    
    let H_xx = H[0][0];
    let H_yy = H[1][1];
    let H_xy = H[0][1];
    
    let det = H_xx * H_yy - H_xy * H_xy;
    let trace = H_xx + H_yy;
    
    let nature = "";
    if (Math.abs(grad[0]) > 1e-2 || Math.abs(grad[1]) > 1e-2) {
        nature = "Point is NOT a critical point (Gradient ≠ 0).";
    } else {
        if (det > 0 && H_xx > 0) nature = "Local Minimum";
        else if (det > 0 && H_xx < 0) nature = "Local Maximum";
        else if (det < 0) nature = "Saddle Point";
        else nature = "Inconclusive (Determinant = 0)";
    }
    
    return { grad, H, det, trace, nature };
}

// UI Binding & Rendering
document.addEventListener('DOMContentLoaded', () => {
    
    // Golden Section Search
    const gsForm = document.getElementById('golden-form');
    if (gsForm) {
        gsForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const resultsDiv = document.getElementById('gs-results');
            const tbody = document.getElementById('gs-table-body');
            const finalDiv = document.getElementById('gs-final');
            
            try {
                const expr = document.getElementById('gs-fx').value;
                const f = parseFunctionXY(expr);
                const xl = parseFloat(document.getElementById('gs-xl').value);
                const xu = parseFloat(document.getElementById('gs-xu').value);
                const maxIter = parseInt(document.getElementById('gs-maxiter').value);
                const optType = document.getElementById('gs-type').value;
                
                const result = goldenSectionSearch(f, xl, xu, optType, maxIter);
                
                tbody.innerHTML = '';
                result.iterations.forEach(step => {
                    const tr = document.createElement('tr');
                    // Format matching the image: i | xl | f(xl) | x2 | f(x2) | x1 | f(x1) | xu | f(xu) | d
                    tr.innerHTML = `
                        <td>${step.iter}</td>
                        <td>${step.xl.toFixed(4)}</td>
                        <td>${isNaN(step.f_xl) ? '-' : step.f_xl.toFixed(4)}</td>
                        <td>${step.x2.toFixed(4)}</td>
                        <td>${step.f2.toFixed(4)}</td>
                        <td>${step.x1.toFixed(4)}</td>
                        <td>${step.f1.toFixed(4)}</td>
                        <td>${step.xu.toFixed(4)}</td>
                        <td>${isNaN(step.f_xu) ? '-' : step.f_xu.toFixed(4)}</td>
                        <td>${step.d.toFixed(4)}</td>
                    `;
                    tbody.appendChild(tr);
                });
                
                finalDiv.className = 'final-result';
                finalDiv.innerHTML = `
                    <div class="result-item"><span>Optimal Point x:</span> <span class="result-value">${result.root.toFixed(5)}</span></div>
                    <div class="result-item"><span>${optType === 'max' ? 'Maximum' : 'Minimum'} Value f(x):</span> <span class="result-value">${result.min_val.toFixed(5)}</span></div>
                `;
                resultsDiv.style.display = 'block';
            } catch (err) {
                finalDiv.className = 'final-result error';
                finalDiv.innerHTML = `<strong>Error:</strong> ${err.message}`;
                tbody.innerHTML = '';
                resultsDiv.style.display = 'block';
            }
        });
    }

    // Gradient Descent
    const gdForm = document.getElementById('gradient-form');
    if (gdForm) {
        gdForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const resultsDiv = document.getElementById('gd-results');
            const tbody = document.getElementById('gd-table-body');
            const finalDiv = document.getElementById('gd-final');
            
            try {
                const expr = document.getElementById('gd-fxy').value;
                const f = parseFunctionXY(expr);
                const x0 = parseFloat(document.getElementById('gd-x0').value);
                const y0 = parseFloat(document.getElementById('gd-y0').value);
                const alpha = parseFloat(document.getElementById('gd-alpha').value);
                const tol = parseFloat(document.getElementById('gd-tol').value);
                const maxIter = parseInt(document.getElementById('gd-maxiter').value);
                
                const result = gradientDescent(f, x0, y0, alpha, tol, maxIter);
                
                const initialEvalDiv = document.getElementById('gd-initial-eval');
                let f_initial = f(x0, y0);
                let initial_grad = computeGradient(f, x0, y0);
                let df_dx = initial_grad[0];
                let df_dy = initial_grad[1];
                let theta = Math.atan2(df_dy, df_dx);
                let theta_deg = theta * (180 / Math.PI);
                let mag = Math.sqrt(df_dx * df_dx + df_dy * df_dy);
                
                initialEvalDiv.innerHTML = `
                    <p>First, our elevation can be determined as f(${x0}, ${y0}) = ${f_initial.toFixed(4)}</p>
                    <p style="margin-top: 1rem;">Next, the partial derivatives can be evaluated,</p>
                    <div style="margin: 1rem 0; padding-left: 1.5rem; font-family: monospace; font-size: 1.2rem; color: var(--primary-color);">
                        ∂f/∂x = ${df_dx.toFixed(4)}<br>
                        ∂f/∂y = ${df_dy.toFixed(4)}
                    </div>
                    <p>which can be used to determine the gradient as</p>
                    <div style="margin: 1rem 0; padding-left: 1.5rem; font-family: monospace; font-size: 1.2rem; color: var(--primary-color);">
                        ∇f = ${df_dx.toFixed(4)}i + ${df_dy.toFixed(4)}j<br>
                        θ = tan<sup>-1</sup>(${df_dy.toFixed(4)} / ${df_dx.toFixed(4)}) = ${theta.toFixed(4)} radians (= ${theta_deg.toFixed(1)}°)
                    </div>
                    <p>relative to the x axis. The slope in this direction, which is the magnitude of ∇f, can be calculated as</p>
                    <div style="margin: 1rem 0; padding-left: 1.5rem; font-family: monospace; font-size: 1.2rem; color: var(--primary-color);">
                        |∇f| = √(${df_dx.toFixed(4)}² + ${df_dy.toFixed(4)}²) = ${mag.toFixed(4)}
                    </div>
                `;
                
                tbody.innerHTML = '';
                result.iterations.forEach(step => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${step.iter}</td>
                        <td>${step.x.toFixed(5)}</td>
                        <td>${step.y.toFixed(5)}</td>
                        <td>${step.grad_x.toFixed(5)}</td>
                        <td>${step.grad_y.toFixed(5)}</td>
                        <td>${step.f_val.toFixed(5)}</td>
                        <td>${typeof step.error === 'number' ? step.error.toFixed(5) : step.error}</td>
                    `;
                    tbody.appendChild(tr);
                });
                
                finalDiv.className = 'final-result';
                finalDiv.innerHTML = `
                    <div class="result-item"><span>Optimal Point (x, y):</span> <span class="result-value">(${result.x.toFixed(5)}, ${result.y.toFixed(5)})</span></div>
                    <div class="result-item"><span>Minimum Value f(x, y):</span> <span class="result-value">${result.min_val.toFixed(5)}</span></div>
                `;
                resultsDiv.style.display = 'block';
            } catch (err) {
                finalDiv.className = 'final-result error';
                finalDiv.innerHTML = `<strong>Error:</strong> ${err.message}`;
                tbody.innerHTML = '';
                resultsDiv.style.display = 'block';
            }
        });
    }

    // Gradients & Hessians
    const hsForm = document.getElementById('hessian-form');
    if (hsForm) {
        hsForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const resultsDiv = document.getElementById('hs-results');
            const displayDiv = document.getElementById('hs-display');
            const finalDiv = document.getElementById('hs-final');
            
            try {
                const expr = document.getElementById('hs-fxy').value;
                const f = parseFunctionXY(expr);
                const x0 = parseFloat(document.getElementById('hs-x0').value);
                const y0 = parseFloat(document.getElementById('hs-y0').value);
                
                const result = analyzeHessian(f, x0, y0);
                
                displayDiv.innerHTML = `
                    <div class="math-block">
                        <span class="math-label">Gradient ∇f:</span>
                        <div class="gradient-vector">
                            <div>${result.grad[0].toFixed(5)}</div>
                            <div>${result.grad[1].toFixed(5)}</div>
                        </div>
                    </div>
                    <div class="math-block">
                        <span class="math-label">Hessian Matrix H:</span>
                        <div class="hessian-matrix">
                            <div>${result.H[0][0].toFixed(5)}</div>
                            <div>${result.H[0][1].toFixed(5)}</div>
                            <div>${result.H[1][0].toFixed(5)}</div>
                            <div>${result.H[1][1].toFixed(5)}</div>
                        </div>
                    </div>
                    <div class="math-block">
                        <span class="math-label">Determinant |H|:</span>
                        <span>${result.det.toFixed(5)}</span>
                    </div>
                `;
                
                finalDiv.className = 'final-result';
                let natureColor = result.nature.includes("Minimum") ? "var(--success-color)" : 
                                 result.nature.includes("Maximum") ? "#ef4444" : 
                                 result.nature.includes("NOT") ? "var(--text-muted)" : "#f59e0b";
                                 
                finalDiv.innerHTML = `
                    <div style="font-size: 1.2rem; margin-bottom: 0.5rem;">Nature of Point:</div>
                    <div style="font-size: 1.5rem; color: ${natureColor}; font-weight: bold;">${result.nature}</div>
                `;
                resultsDiv.style.display = 'block';
            } catch (err) {
                finalDiv.className = 'final-result error';
                finalDiv.innerHTML = `<strong>Error:</strong> ${err.message}`;
                displayDiv.innerHTML = '';
                resultsDiv.style.display = 'block';
            }
        });
    }
});
