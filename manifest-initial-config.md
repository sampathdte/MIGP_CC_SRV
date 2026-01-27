<!-- ---
applications:
  - name: cc-soap-proxy
    memory: 256M
    # disk_quota: 1G
    buildpack: nodejs_buildpack
    command: npm start
    path: .
    services:
      - destination-cc
      - connectivity-cc
      - xsuaa-cc
    env:
      DESTINATION: CC_N2Q -->