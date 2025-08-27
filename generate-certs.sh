#!/bin/bash

# Generate self-signed certificates for development
# HTTPS is required for WebAuthn and screen capture APIs

echo "🔐 Generating self-signed certificates for development..."

# Create certs directory if it doesn't exist
mkdir -p certs

# Generate private key
openssl genrsa -out certs/key.pem 2048

# Generate certificate signing request
openssl req -new -key certs/key.pem -out certs/csr.pem -subj "/C=US/ST=Development/L=Local/O=Secure Remote Desktop/CN=localhost"

# Generate self-signed certificate
openssl x509 -req -days 365 -in certs/csr.pem -signkey certs/key.pem -out certs/cert.pem

# Add Subject Alternative Names for localhost and IP addresses
cat > certs/cert.conf << EOF
[req]
distinguished_name = req_distinguished_name
req_extensions = v3_req
prompt = no

[req_distinguished_name]
C = US
ST = Development
L = Local
O = Secure Remote Desktop
CN = localhost

[v3_req]
keyUsage = keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = *.localhost
IP.1 = 127.0.0.1
IP.2 = ::1
EOF

# Generate new certificate with SAN
openssl req -new -key certs/key.pem -out certs/csr.pem -config certs/cert.conf
openssl x509 -req -days 365 -in certs/csr.pem -signkey certs/key.pem -out certs/cert.pem -extensions v3_req -extfile certs/cert.conf

# Clean up
rm certs/csr.pem certs/cert.conf

echo "✅ Certificates generated successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Trust the certificate in your browser (visit https://localhost:3000 and accept the certificate)"
echo "2. For mobile testing, you may need to trust the certificate on your device"
echo "3. Start the server with: npm start"
echo ""
echo "⚠️  These certificates are for development only. Use proper CA-signed certificates in production."
