import { Express } from 'express';
import axios from 'axios';

export function setupIPCheck(app: Express) {
  // 添加一个端点来检查服务器的出站IP
  app.get('/api/check-ip', async (req, res) => {
    try {
      // 使用多个服务来确认IP地址
      const services = [
        'https://api.ipify.org?format=json',
        'https://ipapi.co/json/',
        'https://api.myip.com'
      ];
      
      const results = [];
      
      for (const service of services) {
        try {
          const response = await axios.get(service, { timeout: 5000 });
          results.push({
            service,
            data: response.data
          });
        } catch (error) {
          console.error(`Failed to fetch from ${service}:`, error);
        }
      }
      
      // 获取主要IP
      let mainIP = '';
      if (results.length > 0) {
        if (results[0].data.ip) {
          mainIP = results[0].data.ip;
        } else if (typeof results[0].data === 'string') {
          mainIP = results[0].data;
        }
      }
      
      res.json({
        success: true,
        outboundIP: mainIP,
        environment: process.env.NODE_ENV || 'development',
        isDeployed: process.env.REPL_ID ? false : true,
        details: results
      });
    } catch (error) {
      console.error('Error checking IP:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to check IP address'
      });
    }
  });
}