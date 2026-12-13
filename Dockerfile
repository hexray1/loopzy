FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html app.js core.js quiz-data.js styles.css /usr/share/nginx/html/

EXPOSE 8080
