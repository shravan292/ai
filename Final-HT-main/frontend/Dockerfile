# Use Node.js image
FROM node:22

# Set working directory
WORKDIR /app

# Copy package.json and install dependencies
COPY package.json ./
RUN npm install

# Copy the entire project
COPY . .

# Expose the port
EXPOSE 5173

# Start the frontend
CMD ["npm", "run", "dev"]
