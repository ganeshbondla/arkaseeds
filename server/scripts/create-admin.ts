// Dev helper: npm run admin:create -w server -- you@example.com 'Password123' "Your Name"
process.argv.splice(2, 0, 'create-admin');
await import('../src/cli');
export {};
