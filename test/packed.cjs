// Copy beside a consumer's node_modules. Use only these trusted, fixed documents.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { LatexToPdf } = require('n8n-nodes-pdf-latex');

const text = '\\documentclass{article}\n\\begin{document}\nHello.\n\\end{document}';

async function convert(params) {
	const options = {
		resource: 'document', operation: 'convert', inputType: 'text', latexContent: text,
		outputBinaryPropertyName: 'pdf', binaryPropertyName: 'source', passes: 2,
		additionalOptions: {}, ...params,
	};
	const [[item]] = await new LatexToPdf().execute.call({
		getInputData: () => [{ json: {} }],
		getNodeParameter: (key) => options[key],
		continueOnFail: () => true,
		helpers: {
			getBinaryDataBuffer: async (index, name) => {
				assert.equal(index, 0);
				assert.equal(name, 'source');
				return Buffer.from(text);
			},
			prepareBinaryData: async (buffer, fileName, mimeType) => ({
				data: buffer.toString('base64'), fileName, mimeType,
			}),
		},
	});
	return item;
}

async function main() {
	const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'packed-latex-'));
	const originalTmp = process.env.TMPDIR;
	process.env.TMPDIR = tmp;
	try {
		// Establish that this fixture works with the container's own engine and cache.
		const control = await fs.mkdtemp(path.join(tmp, 'direct-'));
		await fs.writeFile(path.join(control, 'document.tex'), text);
		execFileSync('lualatex', ['-no-shell-escape', '-interaction=nonstopmode',
			'-halt-on-error', '-jobname=texput', 'document.tex'], { cwd: control, stdio: 'inherit' });
		await fs.rm(control, { recursive: true });
		const invalid = await convert({ latexCmd: 'unknown' });
		assert.match(invalid.json.error, /Select pdflatex/);
		for (const latexCmd of ['pdflatex', 'xelatex', 'lualatex']) {
			for (const inputType of ['text', 'binary']) {
				const item = await convert({ latexCmd, inputType });
				assert.equal(item.json.success, true, item.json.error);
				assert.equal(item.binary.pdf.mimeType, 'application/pdf');
				assert.equal(Buffer.from(item.binary.pdf.data, 'base64').subarray(0, 5).toString(), '%PDF-');
				assert.deepEqual(await fs.readdir(tmp), []);
			}
		}
		const invalidDocument = text.replace('Hello.', '\\undefinedTestCommand');
		const failure = await convert({ latexCmd: 'pdflatex', latexContent: invalidDocument });
		assert.match(failure.json.error, /Undefined control sequence/);
		assert.deepEqual(await fs.readdir(tmp), []);
	} finally {
		if (originalTmp === undefined) delete process.env.TMPDIR;
		else process.env.TMPDIR = originalTmp;
		await fs.rm(tmp, { recursive: true, force: true });
	}
}

main().catch(error => { console.error(error); process.exitCode = 1; });
