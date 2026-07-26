FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
# Copy only source/configuration needed by Vite. This prevents a host
# node_modules directory from replacing the Linux dependencies installed above.
COPY index.html vite.config.js tsconfig.json ./
COPY public ./public
COPY src ./src
ENV VITE_API_URL=http://localhost:3000
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
