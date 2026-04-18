require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const modelRoutes = require('./routes/modelRoutes');
const inferenceRoutes = require('./routes/inferenceRoutes');
const earningRoutes = require('./routes/earningRoutes');
const { startSync } = require('./blockchain/eventListener');


const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());

// Routes
app.use('/api/models', modelRoutes);
app.use('/api/inference', inferenceRoutes);
app.use('/api/earnings', earningRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  
  // Start robust blockchain sync
  startSync().catch(err => {
    console.error('Failed to start blockchain sync:', err.message);
  });
});
