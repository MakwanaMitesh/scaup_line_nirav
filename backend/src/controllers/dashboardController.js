const dashboardService = require('../services/dashboardService');
const { successResponse, errorResponse } = require('../utils/apiResponse');

exports.getDashboardStats = async (req, res) => {
  try {
    const data = await dashboardService.getDashboardAnalytics();
    return successResponse(res, data, 'Dashboard statistics retrieved successfully');
  } catch (error) {
    console.error('Error in getDashboardStats:', error);
    return errorResponse(res, 'Failed to retrieve dashboard analytics', 500);
  }
};
