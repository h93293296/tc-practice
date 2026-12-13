# Student practice page (static, no login)
- The assignment (questions, student id, assignment id, secret token) is in the link's #fragment. Browsers never send the fragment to a server.
- No answer keys are in the page or the link. They stay in the tutor's private ledger.
- Submit posts the answers (JSON) to the endpoint in config.js (FormSubmit relays it by email to the tutor inbox).
- Question types: mc, multi, fill, num, short, long; sections can carry a reading passage.
- Deploy: any static host (GitHub Pages: push these files, Settings > Pages > main / root).
