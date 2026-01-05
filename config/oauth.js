import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import passport from 'passport';
import UserModel from '../models/user.model.js';
import bcryptjs from 'bcryptjs';

export const configurePassport = () => {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_REDIRECT_URI,
    scope: ['profile', 'email']
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      console.log('Google profile received:', profile.emails[0].value);
      
      let user = await UserModel.findOne({ email: profile.emails[0].value });

      if (user) {
        // User exists, update last login
        user.last_login_date = new Date();
        await user.save();
        return done(null, user);
      } else {
        // Create new user
        const randomPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);
        const salt = await bcryptjs.genSalt(10);
        const hashPassword = await bcryptjs.hash(randomPassword, salt);

        user = new UserModel({
          name: profile.displayName,
          email: profile.emails[0].value,
          password: hashPassword,
          avatar: profile.photos[0]?.value || '',
          verify_email: true,
          last_login_date: new Date()
        });

        await user.save();
        return done(null, user);
      }
    } catch (error) {
      console.error('Passport Google Strategy error:', error);
      return done(error, null);
    }
  }));

  passport.serializeUser((user, done) => {
    done(null, user._id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await UserModel.findById(id);
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });
};