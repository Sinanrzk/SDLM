# Use Node.js LTS (Long Term Support) version
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy rest of the application
COPY . .

# Expose Vite dev server port
EXPOSE 5173

# Start Vite development server
# --host flag allows access from outside the container
CMD ["npm", "run", "dev", "--", "--host"]
