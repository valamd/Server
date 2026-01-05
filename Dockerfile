# Use Node.js LTS
FROM node:20

# Set working dir
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy all files
COPY . .

# Expose backend port
EXPOSE 8070

# Start server
CMD ["npm", "run", "dev"]
