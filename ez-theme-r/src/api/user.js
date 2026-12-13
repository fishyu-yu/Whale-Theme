

import request from './request';





export function getUserInfo() {

  return request({

    url: '/user/info',

    method: 'get'

  });

}





export function getIpLocationInfo() {

  return request({

    url: 'https://myip.ipip.net/json',

    method: 'get',

    baseURL: ''
  });

}





export function redeemGiftCard(giftcard) {

  return request({

    url: '/user/redeemgiftcard',

    method: 'post',

    data: { giftcard }

  });

}





export function changePassword(data) {

  return request({

    url: '/user/changePassword',

    method: 'post',

    data

  });

}





export function resetSecurity() {

  return request({

    url: '/user/resetSecurity',

    method: 'get'

  });

}





export function updateRemindSettings(data) {

  return request({

    url: '/user/update',

    method: 'post',

    data

  });

}





export function getActiveSession({ signal } = {}) {
  return request({
    url: '/user/getActiveSession',
    method: 'get',
    signal,
    quiet: true
  });
}





export function getCommConfig() {

  return request({

    url: '/user/comm/config',

    method: 'get'

  });

}





export function getTelegramBotInfo() {

  return request({

    url: '/user/telegram/getBotInfo',

    method: 'get'

  });

}





export function getUserSubscribe({ devices, signal } = {}) {
  return request({
    url: '/user/getSubscribe',
    method: 'get',
    params: devices ? { whale_devices: devices } : undefined,
    signal,
    quiet: Boolean(devices)
  });
}

export function removeActiveSession(id, { signal } = {}) {
  if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id)) throw new TypeError('Invalid session ID');
  return request({
    url: '/user/removeActiveSession',
    method: 'post',
    data: { session_id: id },
    signal,
    quiet: true
  });
}


export function checkInReq(data) {

  return request({

    url: '/user/checkin',

    method: 'post',

    data,
  });

}

export function deleteUser(data) {

  return request({

    url: '/user/deleteAccount',

    method: 'post',

    data,
  });

}
