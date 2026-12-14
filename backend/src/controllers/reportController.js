const reportService = require('../services/reportService');

/**
 * GET /api/admin/reports/executive
 * Returns complete executive business reporting analytics
 */
exports.getExecutiveReport = async (req, res) => {
  try {
    const { datePreset = 'ALL', startDate, endDate, categoryId = 'ALL' } = req.query;

    const report = await reportService.getExecutiveReport({
      datePreset,
      startDate,
      endDate,
      categoryId
    });

    return res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Error compiling executive report:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to compile executive business report'
    });
  }
};

/**
 * GET /api/admin/reports/monthly
 * Returns dedicated 12-month trend matrix
 */
exports.getMonthlyReport = async (req, res) => {
  try {
    const { categoryId = 'ALL' } = req.query;
    const trends = await reportService.getMonthlyTrends(categoryId);
    return res.json({
      success: true,
      data: trends
    });
  } catch (error) {
    console.error('Error fetching monthly report:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch monthly trends'
    });
  }
};
