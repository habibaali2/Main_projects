// =====================================
// Chapter Navigation & UI Setup
// =====================================
document.addEventListener('DOMContentLoaded', () => {
    // Chapter Switching
    const chapBtns = document.querySelectorAll('.chap-btn');
    const chapContents = document.querySelectorAll('.chapter-content');

    chapBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            chapBtns.forEach(b => b.classList.remove('active'));
            chapContents.forEach(c => c.style.display = 'none');
            
            btn.classList.add('active');
            document.getElementById(btn.getAttribute('data-chap')).style.display = 'block';
        });
    });

    // Generate Matrix Inputs
    document.querySelectorAll('.gen-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const method = e.target.getAttribute('data-method');
            const size = parseInt(document.getElementById(`${method}-size`).value);
            const container = document.getElementById(`${method}-matrix-container`);
            
            let html = '';
            for(let i=0; i<size; i++) {
                html += '<div class="matrix-row">';
                for(let j=0; j<size; j++) {
                    html += `<input type="number" step="any" class="matrix-cell a-cell" data-row="${i}" data-col="${j}" required placeholder="a${i+1},${j+1}">`;
                }
                html += '<div class="matrix-divider"></div>';
                html += `<input type="number" step="any" class="matrix-cell matrix-b-cell b-cell" data-row="${i}" required placeholder="b${i+1}">`;
                html += '</div>';
            }
            container.innerHTML = html;
            document.getElementById(`${method}-form`).style.display = 'block';
            document.getElementById(`${method}-results`).style.display = 'none';
        });
    });

    // Fill Example
    const examples = {
        'ge': { A: [[2, 1, 1], [4, 1, 0], [-2, 2, 1]], B: [8, 11, 3] },
        'gj': { A: [[2, 1, 1], [4, 1, 0], [-2, 2, 1]], B: [8, 11, 3] },
        'cr': { A: [[2, 1, 1], [4, 1, 0], [-2, 2, 1]], B: [8, 11, 3] },
        'lu': { A: [[2, 1, -1], [5, 2, 2], [3, 1, 1]], B: [1, -4, 5] },
        'pp': { A: [[2, 1, 1], [4, 1, 0], [-2, 2, 1]], B: [8, 11, 3] }
    };

    document.querySelectorAll('.fill-example-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const method = e.target.getAttribute('data-method');
            const ex = examples[method];
            const size = ex.A.length;
            
            // Set size input to match example
            document.getElementById(`${method}-size`).value = size;
            
            // Generate matrix if not present or size changed
            const container = document.getElementById(`${method}-matrix-container`);
            if (container.children.length !== size) {
                document.querySelector(`.gen-btn[data-method="${method}"]`).click();
            }

            // Fill A
            container.querySelectorAll('.a-cell').forEach(input => {
                const r = parseInt(input.getAttribute('data-row'));
                const c = parseInt(input.getAttribute('data-col'));
                input.value = ex.A[r][c];
            });
            // Fill B
            container.querySelectorAll('.b-cell').forEach(input => {
                const r = parseInt(input.getAttribute('data-row'));
                input.value = ex.B[r];
            });
        });
    });
});

// =====================================
// Helpers
// =====================================
function getMatrixFromForm(method) {
    const container = document.getElementById(`${method}-matrix-container`);
    const size = parseInt(document.getElementById(`${method}-size`).value);
    
    let A = Array(size).fill(0).map(() => Array(size).fill(0));
    let B = Array(size).fill(0);

    container.querySelectorAll('.a-cell').forEach(input => {
        const r = parseInt(input.getAttribute('data-row'));
        const c = parseInt(input.getAttribute('data-col'));
        A[r][c] = parseFloat(input.value);
    });

    container.querySelectorAll('.b-cell').forEach(input => {
        const r = parseInt(input.getAttribute('data-row'));
        B[r] = parseFloat(input.value);
    });

    return { A, B };
}

function renderSteps(method, steps, solution) {
    const stepsDiv = document.getElementById(`${method}-steps`);
    const finalDiv = document.getElementById(`${method}-final`);
    
    stepsDiv.innerHTML = '';
    steps.forEach(step => {
        const desc = document.createElement('div');
        desc.className = 'step-description';
        desc.innerHTML = step.desc; // Changed to innerHTML to support <br>
        stepsDiv.appendChild(desc);
        
        if (step.matrix && step.matrix.length > 0) {
            const table = document.createElement('table');
            table.className = 'step-matrix';
            
            step.matrix.forEach(row => {
                const tr = document.createElement('tr');
                row.forEach((val, colIdx) => {
                    const td = document.createElement('td');
                    if (colIdx === row.length - 1 && row.length > Math.floor(row.length / 2)) {
                        if(row.length > 2 && typeof val === 'number') td.className = 'b-col';
                    }
                    if (val === " | ") td.className = 'b-col';
                    td.innerHTML = (typeof val === 'number') ? val.toPrecision(5).replace(/\.0+$/, '').replace(/(\.\d*?[1-9])0+$/, '$1') : val;
                    tr.appendChild(td);
                });
                table.appendChild(tr);
            });
            stepsDiv.appendChild(table);
        }
    });

    if (solution) {
        finalDiv.className = 'final-result';
        let solHtml = '<strong>The back substitution gives:</strong><br>';
        solution.forEach((x, i) => {
            solHtml += `x<sub>${i+1}</sub> = ${x.toPrecision(5)} &nbsp;&nbsp;`;
        });
        finalDiv.innerHTML = solHtml;
    } else {
        finalDiv.innerHTML = '';
    }

    document.getElementById(`${method}-results`).style.display = 'block';
}

function displayLinAlgError(method, msg) {
    const stepsDiv = document.getElementById(`${method}-steps`);
    const finalDiv = document.getElementById(`${method}-final`);
    stepsDiv.innerHTML = '';
    finalDiv.className = 'final-result error';
    finalDiv.innerHTML = `<strong>Error:</strong> ${msg}`;
    document.getElementById(`${method}-results`).style.display = 'block';
}

function cloneMatrix(M) { return M.map(row => [...row]); }

// =====================================
// Algorithms
// =====================================

function gaussElim(A, B) {
    let n = A.length;
    let steps = [];
    let M = cloneMatrix(A);
    let V = [...B];
    
    let aug = M.map((row, i) => [...row, V[i]]);
    steps.push({ desc: "The augmented matrix is:", matrix: cloneMatrix(aug) });

    for (let i = 0; i < n; i++) {
        if (Math.abs(M[i][i]) < 1e-10) throw new Error("Zero pivot encountered. Matrix may be singular or requires partial pivoting.");
        
        for (let j = i + 1; j < n; j++) {
            let factor = M[j][i] / M[i][i];
            for (let k = i; k < n; k++) {
                M[j][k] -= factor * M[i][k];
            }
            V[j] -= factor * V[i];
            
            if (factor !== 0) {
                aug = M.map((r, idx) => [...r, V[idx]]);
                steps.push({ 
                    desc: `m<sub>${j+1}${i+1}</sub> = a<sub>${j+1}${i+1}</sub> / a<sub>${i+1}${i+1}</sub> = ${factor.toPrecision(4)}<br>Multiply Eq.${i+1} by m<sub>${j+1}${i+1}</sub> and subtract the result from Eq.${j+1} to give:<br>E<sub>${j+1}</sub> - (m<sub>${j+1}${i+1}</sub>)E<sub>${i+1}</sub> → E<sub>${j+1}</sub>`, 
                    matrix: cloneMatrix(aug) 
                });
            }
        }
    }

    let X = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let sum = V[i];
        for (let j = i + 1; j < n; j++) sum -= M[i][j] * X[j];
        X[i] = sum / M[i][i];
    }
    return { steps, solution: X };
}

function gaussJordanElim(A, B) {
    let n = A.length;
    let steps = [];
    let M = cloneMatrix(A);
    let V = [...B];
    
    let aug = M.map((row, i) => [...row, V[i]]);
    steps.push({ desc: "Initial Augmented Matrix", matrix: cloneMatrix(aug) });

    for (let i = 0; i < n; i++) {
        if (Math.abs(M[i][i]) < 1e-10) throw new Error("Zero pivot encountered.");
        
        let pivot = M[i][i];
        for (let k = 0; k < n; k++) M[i][k] /= pivot;
        V[i] /= pivot;
        
        aug = M.map((r, idx) => [...r, V[idx]]);
        steps.push({ desc: `R${i+1} ← R${i+1} / ${pivot.toPrecision(4)}`, matrix: cloneMatrix(aug) });

        for (let j = 0; j < n; j++) {
            if (i !== j) {
                let factor = M[j][i];
                for (let k = 0; k < n; k++) M[j][k] -= factor * M[i][k];
                V[j] -= factor * V[i];
                
                if (factor !== 0) {
                    aug = M.map((r, idx) => [...r, V[idx]]);
                    steps.push({ desc: `R${j+1} ← R${j+1} - (${factor.toPrecision(4)}) * R${i+1}`, matrix: cloneMatrix(aug) });
                }
            }
        }
    }
    return { steps, solution: V };
}

function luDecomp(A, B) {
    let n = A.length;
    let steps = [];
    let L = Array(n).fill(0).map((_, i) => Array(n).fill(0).map((_, j) => (i === j ? 1 : 0)));
    let U = cloneMatrix(A);

    steps.push({ desc: "Initial Matrix A:", matrix: cloneMatrix(A) });

    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            if (Math.abs(U[i][i]) < 1e-10) throw new Error("Zero pivot encountered.");
            let factor = U[j][i] / U[i][i];
            L[j][i] = factor;
            for (let k = i; k < n; k++) {
                U[j][k] -= factor * U[i][k];
            }
            if (factor !== 0) {
                steps.push({ desc: `m<sub>${j+1}${i+1}</sub> = a<sub>${j+1}${i+1}</sub> / a<sub>${i+1}${i+1}</sub> = ${factor.toPrecision(4)}<br>E<sub>${j+1}</sub> - (m<sub>${j+1}${i+1}</sub>)E<sub>${i+1}</sub> → E<sub>${j+1}</sub>`, matrix: cloneMatrix(U) });
            }
        }
    }

    // Add L and U explicit step
    steps.push({ desc: "Thus, upper triangular matrix is U, and lower triangular matrix is L:", matrix: U.map((row, rIdx) => [...L[rIdx], " | ", ...row]) });

    // Forward substitution LY = B (or Lc = b)
    let C = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
        let sum = B[i];
        for (let j = 0; j < i; j++) sum -= L[i][j] * C[j];
        C[i] = sum;
    }
    
    // Create a visual step for Lc = b
    let Lc_b = L.map((row, rIdx) => [...row, " | ", `c${rIdx+1}`, " | ", B[rIdx]]);
    steps.push({ desc: "Firstly, we solve the system Lc = b:", matrix: Lc_b });
    
    let c_vals = C.map((c, i) => `c<sub>${i+1}</sub> = ${c.toPrecision(5)}`).join(" , ");
    steps.push({ desc: `now solve these equations by forward substitution<br><br><strong>${c_vals}</strong>`, matrix: [] });

    // Backward substitution UX = C
    let X = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let sum = C[i];
        for (let j = i + 1; j < n; j++) sum -= U[i][j] * X[j];
        X[i] = sum / U[i][i];
    }

    let Ux_c = U.map((row, rIdx) => [...row, " | ", `x${rIdx+1}`, " | ", C[rIdx]]);
    steps.push({ desc: "Secondly, we solve the system Ux = c:", matrix: Ux_c });

    return { steps, solution: X };
}

function determinant(M) {
    let n = M.length;
    if (n === 1) return M[0][0];
    if (n === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
    let det = 0;
    for (let i = 0; i < n; i++) {
        let sub = M.slice(1).map(row => row.filter((_, j) => j !== i));
        det += M[0][i] * determinant(sub) * (i % 2 === 0 ? 1 : -1);
    }
    return det;
}

function cramers(A, B) {
    let n = A.length;
    let steps = [];
    
    steps.push({ desc: "First, evaluate the determinant of the coefficient matrix as shown in the next step", matrix: cloneMatrix(A) });
    
    let detA = determinant(A);
    steps.push({ desc: `A = ${detA.toPrecision(5).replace(/\.0+$/, '')}`, matrix: [] });

    if (Math.abs(detA) < 1e-10) throw new Error("Determinant is zero. Cramer's rule fails.");

    steps.push({ desc: "<br>Replace that x-column with answer-column and evaluate the determinant", matrix: [] });

    let X = new Array(n).fill(0);
    let dets = [];
    for (let i = 0; i < n; i++) {
        let Ai = cloneMatrix(A);
        for (let j = 0; j < n; j++) Ai[j][i] = B[j];
        let detAi = determinant(Ai);
        dets.push(detAi);
        
        steps.push({ desc: "", matrix: Ai });
        steps.push({ desc: `A<sub>${i+1}</sub> = ${detAi.toPrecision(5).replace(/\.0+$/, '')}`, matrix: [] });
        
        X[i] = detAi / detA;
    }
    
    let solHtml = "<br><strong>The solution is</strong><br><br>";
    for (let i = 0; i < n; i++) {
        solHtml += `x<sub>${i+1}</sub> = A<sub>${i+1}</sub> / A = ${dets[i].toPrecision(5).replace(/\.0+$/, '')} / ${detA.toPrecision(5).replace(/\.0+$/, '')} = ${X[i].toPrecision(5).replace(/\.0+$/, '')}<br><br>`;
    }
    steps.push({ desc: solHtml, matrix: [] });

    return { steps, solution: null }; // Pass null for solution so the default "The back substitution gives" block isn't shown
}

function partialPivot(A, B) {
    let n = A.length;
    let steps = [];
    let M = cloneMatrix(A);
    let V = [...B];
    
    let aug = M.map((row, i) => [...row, V[i]]);
    steps.push({ desc: "Initial Augmented Matrix", matrix: cloneMatrix(aug) });

    for (let i = 0; i < n; i++) {
        // Pivoting
        let maxRow = i;
        for (let k = i + 1; k < n; k++) {
            if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) {
                maxRow = k;
            }
        }
        
        if (maxRow !== i) {
            let tempM = M[i]; M[i] = M[maxRow]; M[maxRow] = tempM;
            let tempV = V[i]; V[i] = V[maxRow]; V[maxRow] = tempV;
            
            aug = M.map((r, idx) => [...r, V[idx]]);
            steps.push({ desc: `Swap R${i+1} and R${maxRow+1}`, matrix: cloneMatrix(aug) });
        }

        if (Math.abs(M[i][i]) < 1e-10) throw new Error("Singular matrix.");

        for (let j = i + 1; j < n; j++) {
            let factor = M[j][i] / M[i][i];
            for (let k = i; k < n; k++) M[j][k] -= factor * M[i][k];
            V[j] -= factor * V[i];
            
            if (factor !== 0) {
                aug = M.map((r, idx) => [...r, V[idx]]);
                steps.push({ desc: `R${j+1} ← R${j+1} - (${factor.toPrecision(4)}) * R${i+1}`, matrix: cloneMatrix(aug) });
            }
        }
    }

    let X = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let sum = V[i];
        for (let j = i + 1; j < n; j++) sum -= M[i][j] * X[j];
        X[i] = sum / M[i][i];
    }
    return { steps, solution: X };
}

// =====================================
// Event Listeners
// =====================================
document.addEventListener('DOMContentLoaded', () => {
    const bindForm = (method, solver) => {
        const form = document.getElementById(`${method}-form`);
        if(form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                try {
                    const { A, B } = getMatrixFromForm(method);
                    const result = solver(A, B);
                    renderSteps(method, result.steps, result.solution);
                } catch (err) {
                    displayLinAlgError(method, err.message);
                }
            });
        }
    };

    bindForm('ge', gaussElim);
    bindForm('gj', gaussJordanElim);
    bindForm('lu', luDecomp);
    bindForm('cr', cramers);
    bindForm('pp', partialPivot);
});
