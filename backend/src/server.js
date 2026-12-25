import 'dotenv/config';

const { default: app } = await import('./app.js');
const { startScheduler } = await import('./push.js');
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Carnet sur http://localhost:${port}`));
startScheduler();
