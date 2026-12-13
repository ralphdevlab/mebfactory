// The looks on the Lookbook page, in order. Edit freely: each look is a
// title, the school collection it belongs to, and the products in it, by
// their exact product name (names are the same in every environment, while
// database ids are not). A product that can't be found is skipped, and a
// look with no products left is hidden.
//
// The look's photo is the first piece's main photo until real lookbook
// photography exists; set `image` to a photo URL to override it.
export interface LookConfig {
  title: string
  collection: string
  pieces: string[]
  image?: string
}

export const LOOKBOOK_TITLE = 'Game day, every day'
export const LOOKBOOK_BLURB =
  'Six looks from our college capsules, styled head to toe. Swipe through them and tap any piece to shop it.'

export const LOOKS: LookConfig[] = [
  { title: 'Game day', collection: 'uf', pieces: ['UF Oversized Hoodie', 'UF Biker Shorts'] },
  { title: 'Varsity weekend', collection: 'fsu', pieces: ['FSU Crewneck', 'FSU Mini Skirt'] },
  { title: 'Homecoming', collection: 'famu', pieces: ['FAMU Cropped Jacket', 'FAMU Wide Leg Pants'] },
  { title: 'Campus run', collection: 'fau', pieces: ['FAU Varsity Tee', 'FAU Running Shorts'] },
  { title: 'Night out', collection: 'bcu', pieces: ['BCU Ribbed Tank', 'BCU Satin Skirt'] },
  { title: 'Study hall', collection: 'howard', pieces: ['Howard Zip-Up', 'Howard Sweatpants'] },
]
