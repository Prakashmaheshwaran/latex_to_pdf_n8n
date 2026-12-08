# 0.2.0

- Compile trusted documents in per-item private directories using direct engine invocation with shell escape disabled. Compiler status and selected diagnostics are retained; n8n-managed binary inputs use the host helper.
- Six packed conversions (three engines × text/binary input) passed on Alpine 3.21.7 with `n8n-workflow@1.82.0`, an unprivileged user and a writable TeX cache.
- [#1](https://github.com/Prakashmaheshwaran/latex_to_pdf_n8n/issues/1): those tests do not establish the cause of the original missing log.
- [#25](https://github.com/Prakashmaheshwaran/latex_to_pdf_n8n/issues/25): Node `>=18.10` is a manifest minimum, not universal Node 18 hosting support. Strict install/load passed with workflow 1.20.0 on Node 18.10.0; 1.0.0, 1.80.0 and 1.120.0 failed. All four peers passed on Node 20.19.0 and 22.23.5. Use a Node version supported by the installed n8n host.
