import axios from 'axios';

async function getToken() {
  try {
    const response = await axios.post(
      `${process.env.GOLDENGGATEX_API_URL}/auth/createtoken`,
      {
        clientId: process.env.GAME_CLIENT_ID,
        clientSecret: process.env.GAME_CLIENT_SECRET
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Accept': '*/*'
        }
      }
    );
    return response.data.token;
  } catch (error) {
    console.error('Error getting token:', error.response?.data || error.message);
    throw error;
  }
}

async function getVendors() {
  try {
    const token = await getToken();
    console.log('Token obtained successfully');
    
    const response = await axios.get(
      `${process.env.GOLDENGGATEX_API_URL}/vendors/list`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('\n=== Available Vendors ===');
    console.log(JSON.stringify(response.data, null, 2));
    
    if (response.data.success && response.data.message) {
      console.log('\n=== Vendor Summary ===');
      response.data.message.forEach(vendor => {
        console.log(`- ${vendor.name} (${vendor.vendorCode}) - Type: ${vendor.type === 1 ? 'Live Casino' : vendor.type === 2 ? 'Slot' : 'Mini-game'}`);
      });
    }
  } catch (error) {
    console.error('Error getting vendors:', error.response?.data || error.message);
  }
}

getVendors();