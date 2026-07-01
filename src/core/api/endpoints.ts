/**
 * Tập hợp endpoint của backend hiện tại (trích từ source cũ longrun-editor).
 * Phase 1 chỉ khai báo path; typed methods sẽ được build ở Phase 3.
 */
export const endpoints = {
  auth: {
    signin: '/auth/signin',
    signup: '/auth/signup',
    active: '/auth/active',
    sendOtp: '/auth/send/confirm/otp',
    forgotPassword: '/auth/forgotpassword',
    changePassword: '/auth/changepassword',
    checkUser: '/user/check',
  },
  user: {
    profile: '/user/profile',
  },
  font: {
    css: '/font/css',
    list: '/font/list',
  },
  template: {
    base: '/template/',
    list: '/template/list',
    design: '/template/design',
    detail: (id: string) => `/template/${id}`,
  },
  product: {
    base: '/product/',
    detail: (id: string) => `/product/${id}`,
    categoryList: '/product/category/list',
    categoryDetail: (id: string) => `/product/category/${id}`,
  },
  photo: {
    list: '/photo/list',
    tags: '/photo/tags',
    userList: '/photo/user/list',
    user: '/photo/user',
    userDelete: (id: string) => `/photo/user/${id}`,
  },
  picture: {
    list: '/picture/list',
    tags: '/picture/tags',
  },
  text: {
    images: '/text/images',
    tags: '/text/tags',
  },
  background: {
    colors: '/background/colors',
    gradients: '/background/gradients',
    patterns: '/background/patterns',
    images: '/background/images',
    tags: '/background/tags',
  },
  store: {
    list: '/store/list',
  },
  cart: '/cart',
  media: {
    identification: '/identification',
    create: '/create',
    mockup: '/mockup/',
  },
} as const
