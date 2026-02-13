const eventRegistrationService = require('../services/eventRegistrationService');

/**
 * Event Registration Controller
 */
class EventRegistrationController {
  /**
   * Register for an event
   * POST /api/events/:eventId/register
   */
  async registerForEvent(req, res) {
    try {
      const { eventId } = req.params;
      const registrationData = req.body;

      console.log('📝 [EventRegistrationController] Registration request for event:', eventId);
      console.log('📝 [EventRegistrationController] Data:', registrationData);

      const result = await eventRegistrationService.registerForEvent(eventId, registrationData);

      res.status(201).json({
        success: true,
        message: 'Registration successful',
        data: result,
      });
    } catch (error) {
      console.error('❌ [EventRegistrationController] Registration error:', error.message);
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Get all registrations for an event
   * GET /api/events/:eventId/registrations
   */
  async getEventRegistrations(req, res) {
    try {
      const { eventId } = req.params;
      const registrations = await eventRegistrationService.getEventRegistrations(eventId);

      res.status(200).json({
        success: true,
        data: registrations,
      });
    } catch (error) {
      console.error('❌ [EventRegistrationController] Get registrations error:', error.message);
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * Get user's registrations
   * GET /api/events/my-registrations
   */
  async getMyRegistrations(req, res) {
    try {
      const { email } = req.query;
      const registrations = await eventRegistrationService.getUserRegistrations(email);

      res.status(200).json({
        success: true,
        data: registrations,
      });
    } catch (error) {
      console.error('❌ [EventRegistrationController] Get user registrations error:', error.message);
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new EventRegistrationController();
