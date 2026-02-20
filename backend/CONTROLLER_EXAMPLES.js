/**
 * Example Controller Demonstrating Authorization Usage
 * 
 * This file shows how to work with the authorization system in controllers
 */

const prisma = require('../config/database');
const { generateTokenAndSetCookie } = require('../config/jwt');

/**
 * Example 1: Public endpoint - No authentication required
 */
exports.getPublicData = async (req, res) => {
  try {
    // Anyone can access this
    const data = await prisma.event.findMany({
      where: { status: 'PUBLISHED' },
    });
    
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Example 2: Authenticated endpoint - User info available
 * Route: router.get('/protected', verifyToken, controller.getProtectedData)
 */
exports.getProtectedData = async (req, res) => {
  try {
    // req.user is automatically attached by verifyToken middleware
    const currentUser = req.user;
    
    console.log('User ID:', currentUser.id);
    console.log('User Role:', currentUser.role);
    console.log('User Email:', currentUser.email);
    
    // Use user info for business logic
    const data = await prisma.someModel.findMany({
      where: { userId: currentUser.id },
    });
    
    res.json({ 
      success: true, 
      data,
      user: {
        id: currentUser.id,
        role: currentUser.role,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Example 3: Admin-only endpoint
 * Route: router.post('/admin-action', verifyToken, authorizeRoles(['ADMIN']), controller.adminAction)
 */
exports.adminAction = async (req, res) => {
  try {
    // At this point, we know the user is an ADMIN
    // The authorizeRoles middleware already verified this
    
    const adminUser = req.user;
    console.log('Admin performing action:', adminUser.email);
    
    // Perform admin-specific operations
    const result = await prisma.someModel.create({
      data: {
        ...req.body,
        createdBy: adminUser.id,
      },
    });
    
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Example 4: Multi-role endpoint
 * Route: router.get('/lab-data', verifyToken, authorizeRoles(['LABORATORY', 'ADMIN']), controller.getLabData)
 */
exports.getLabData = async (req, res) => {
  try {
    const currentUser = req.user;
    
    // Different logic based on role
    if (currentUser.role === 'ADMIN') {
      // Admin sees all laboratories
      const labs = await prisma.laboratoire.findMany();
      return res.json({ success: true, data: labs });
    }
    
    if (currentUser.role === 'LABORATORY') {
      // Laboratory sees only their own data
      const lab = await prisma.laboratoire.findUnique({
        where: { userId: currentUser.id },
      });
      return res.json({ success: true, data: lab });
    }
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Example 5: Login endpoint - Generate token
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }
    
    // Verify password (assuming you have a password verification function)
    // const isValid = await verifyPassword(password, user.password);
    // if (!isValid) return res.status(401).json({ ... });
    
    // Generate token and set cookie
    const token = generateTokenAndSetCookie(res, user);
    
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          nom: user.nom,
          prenom: user.prenom,
          email: user.email,
          role: user.role,
        },
        token, // Optional: also send in response body for mobile/API clients
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Example 6: Checking user's own data vs others
 * Route: router.get('/users/:id', verifyToken, controller.getUserProfile)
 */
exports.getUserProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUser = req.user;
    
    // Check if user is requesting their own profile
    const isOwnProfile = currentUser.id === id;
    
    // Check if user is admin
    const isAdmin = currentUser.role === 'ADMIN';
    
    // Only allow if it's their own profile OR if they're an admin
    if (!isOwnProfile && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You can only view your own profile',
      });
    }
    
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        role: true,
        // Don't include sensitive fields like password
      },
    });
    
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Example 7: Ownership check before modification
 * Route: router.put('/events/:id', verifyToken, controller.updateEvent)
 */
exports.updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUser = req.user;
    
    // Fetch the event
    const event = await prisma.event.findUnique({
      where: { id },
    });
    
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }
    
    // Check if user owns this event or is admin
    const isOwner = event.createdById === currentUser.id;
    const isAdmin = currentUser.role === 'ADMIN';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You can only update your own events',
      });
    }
    
    // Update the event
    const updatedEvent = await prisma.event.update({
      where: { id },
      data: req.body,
    });
    
    res.json({ success: true, data: updatedEvent });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Example 8: Role-specific data filtering
 * Route: router.get('/registrations', verifyToken, controller.getRegistrations)
 */
exports.getRegistrations = async (req, res) => {
  try {
    const currentUser = req.user;
    let where = {};
    
    // Filter based on role
    switch (currentUser.role) {
      case 'ADMIN':
        // Admin sees all registrations
        break;
        
      case 'LABORATORY':
        // Laboratory sees only registrations requesting their sponsorship
        const lab = await prisma.laboratoire.findUnique({
          where: { userId: currentUser.id },
        });
        where.requestedLaboratoryId = lab?.id;
        break;
        
      case 'PARTICIPANT':
        // Participants see only their own registrations
        where.userId = currentUser.id;
        break;
        
      default:
        return res.status(403).json({
          success: false,
          message: 'Unauthorized role',
        });
    }
    
    const registrations = await prisma.eventRegistration.findMany({
      where,
      include: {
        event: true,
      },
    });
    
    res.json({ success: true, data: registrations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Example 9: Optional authentication - Different response based on auth status
 * Route: router.get('/events', optionalAuthenticate, controller.getEvents)
 */
exports.getEvents = async (req, res) => {
  try {
    const currentUser = req.user; // May be undefined if not authenticated
    
    let where = { status: 'PUBLISHED' };
    let include = {};
    
    if (currentUser) {
      // Authenticated users get more info
      include = {
        registrations: {
          where: { userId: currentUser.id },
        },
      };
    }
    
    const events = await prisma.event.findMany({
      where,
      include,
    });
    
    res.json({ 
      success: true, 
      data: events,
      authenticated: !!currentUser,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Example 10: Email verification check
 * Route: router.post('/sensitive-action', verifyToken, requireVerified, controller.sensitiveAction)
 */
exports.sensitiveAction = async (req, res) => {
  try {
    const currentUser = req.user;
    
    // At this point, we know:
    // 1. User is authenticated (verifyToken)
    // 2. User's email is verified (requireVerified)
    
    console.log('Verified user performing action:', currentUser.email);
    
    // Perform the sensitive action
    const result = await prisma.someModel.create({
      data: {
        ...req.body,
        userId: currentUser.id,
      },
    });
    
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getPublicData,
  getProtectedData,
  adminAction,
  getLabData,
  login,
  getUserProfile,
  updateEvent,
  getRegistrations,
  getEvents,
  sensitiveAction,
};
