/**
 * Photos for the home page, from Unsplash (free licence: no fee, no
 * attribution needed, though we credit Unsplash in the footer). They show the
 * kind of work Dhondo is for. They are not photos of Dhondo Captains, so never
 * caption them with names or claims about a real person.
 *
 * Before launch: copy them into our own storage and point `src` there.
 */

export interface Photo {
  id: string;
  alt: string;
}

export const PHOTOS = {
  plumber: {
    id: 'photo-1676210134188-4c05dd172f89',
    alt: 'A plumber fitting the pipes under a basin',
  },
  electrician: {
    id: 'photo-1641194298727-fa6e5401bf1b',
    alt: 'Electricians working on overhead power lines',
  },
  ac: { id: 'photo-1762341123870-d706f257a12e', alt: 'A split air conditioner on a white wall' },
  cook: { id: 'photo-1786640442878-0c216561af21', alt: 'Hands shaping a roti on a griddle' },
  tailor: { id: 'photo-1780504863007-44f229d4d33f', alt: 'A tailor stitching at a sewing machine' },
  tailorShop: {
    id: 'photo-1521401415461-83e7162b8e64',
    alt: 'An older tailor at work in his shop',
  },
  appliance: { id: 'photo-1601997973052-1e6f025ef04f', alt: 'A repairman rewinding a fan motor' },
  workshop: { id: 'photo-1780504863009-5fad6e8e91f8', alt: 'A repair stall with tools and parts' },
  street: { id: 'photo-1589820745206-c6b6d3602361', alt: 'A busy Indian street at sunset' },
  lane: {
    id: 'photo-1662663489539-baefae8aaae1',
    alt: 'Two people walking down a tree-lined road in warm evening light',
  },
  portrait: { id: 'photo-1634021066527-722bd4bf2033', alt: 'Portrait of a man in a red turban' },
  portraitShop: {
    id: 'photo-1779231127295-0da8742add83',
    alt: 'A man sitting at the counter of his small shop',
  },
  tools: { id: 'photo-1606676539940-12768ce0e762', alt: 'A power drill and tools on a workbench' },
  homes: { id: 'photo-1775582336464-7a5311bf6848', alt: 'Apartment towers against an evening sky' },
} satisfies Record<string, Photo>;

/** A sized, cropped, compressed Unsplash URL. */
export const photoSrc = (photo: Photo, width = 1400) =>
  `https://images.unsplash.com/${photo.id}?auto=format&fit=crop&w=${width}&q=72`;
