#!/bin/bash
# ============================================================
#  RhythmCloud – EC2 User Data / Bootstrap Script
#  This runs automatically when an instance launches via ASG.
#  ⚠️ CHANGE lines marked with CHANGE before saving the Launch Template.
# ============================================================
set -e
exec > /var/log/rhythmcloud-init.log 2>&1

echo "=== RhythmCloud Bootstrap Starting ==="

# ── 1. System Update ──
yum update -y
yum install -y git nginx

# ── 2. Install Node.js 20 ──
curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
yum install -y nodejs

# ── 3. Install PM2 (process manager) ──
npm install -g pm2

# ── 4. Pull application code ──
#  ⚠️ CHANGE: replace with your actual CodeDeploy S3 bucket or Git repo
#  Option A: From S3
#    aws s3 cp s3://REPLACE_WITH_S3_BUCKET/app.zip /home/ec2-user/app.zip
#    unzip /home/ec2-user/app.zip -d /home/ec2-user/rhythmcloud
#  Option B: From GitHub (shown below)
cd /home/ec2-user
# ⚠️ CHANGE: replace with your GitHub repo URL
git clone https://github.com/REPLACE_WITH_YOUR_REPO/rhythmcloud.git || echo "Using pre-baked AMI code"

# ── 5. Backend Setup ──
cd /home/ec2-user/rhythmcloud/backend
npm install --production

# ⚠️ CHANGE: set real values here or use AWS Systems Manager Parameter Store
cat > .env <<EOF
PORT=5000
# ⚠️ CHANGE:
DB_HOST=REPLACE_WITH_RDS_ENDPOINT.rds.amazonaws.com
DB_USER=admin
DB_PASS=REPLACE_WITH_RDS_PASSWORD
DB_NAME=rhythmcloud
DB_PORT=3306
CORS_ORIGIN=http://REPLACE_WITH_EXTERNAL_ALB_DNS
S3_BUCKET=REPLACE_WITH_S3_BUCKET
AWS_REGION=us-east-1
EOF

# ── 6. Start Backend with PM2 ──
pm2 start server.js --name rhythmcloud-api
pm2 startup systemd -u ec2-user --hp /home/ec2-user
pm2 save

# ── 7. Configure Nginx as Reverse Proxy ──
cat > /etc/nginx/conf.d/rhythmcloud.conf <<'NGINX'
server {
    listen 80;
    server_name _;

    # Frontend static files
    root /home/ec2-user/rhythmcloud/frontend;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Backend API proxy
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }

    # Health check endpoint (used by ALB target group)
    location /health {
        proxy_pass http://127.0.0.1:5000/health;
    }
}
NGINX

# ── 8. Start Nginx ──
systemctl enable nginx
systemctl start nginx

echo "=== RhythmCloud Bootstrap Complete ==="
