import mongoose from 'mongoose';

const requestLogSchema = new mongoose.Schema({
  requestId: {
    type: String,
    required: true,
    index: true
  },
  method: {
    type: String,
    required: true,
    enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD']
  },
  path: {
    type: String,
    required: true,
    index: true
  },
  query: {
    type: Map,
    of: String
  },
  headers: {
    type: Map,
    of: String
  },
  body: {
    type: mongoose.Schema.Types.Mixed
  },
  userId: {
    type: String,
    index: true,
    sparse: true
  },
  userRole: String,
  ip: String,
  userAgent: String,
  
  // Response data
  statusCode: Number,
  responseTime: Number,
  responseSize: Number,
  
  // Proxy info
  targetService: String,
  targetUrl: String,
  
  // Error info
  error: {
    code: String,
    message: String,
    stack: String
  },
  
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 30 * 24 * 60 * 60 // 30 days TTL
  }
});

// Index for querying by date range
requestLogSchema.index({ createdAt: -1 });

// Index for user requests
requestLogSchema.index({ userId: 1, createdAt: -1 });

const RequestLog = mongoose.model('RequestLog', requestLogSchema);

export default RequestLog;