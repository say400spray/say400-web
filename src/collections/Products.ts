import type { CollectionConfig } from 'payload'

import { isAdmin } from '../access'

export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'price', 'active', 'updatedAt'],
    group: 'Shop',
  },
  access: {
    // visitors only see active products
    read: ({ req: { user } }) => user?.collection === 'users' || { active: { equals: true } },
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Used in the URL, e.g. "product-name"' },
    },
    { name: 'shortDescription', type: 'textarea' },
    { name: 'description', type: 'textarea' },
    {
      type: 'row',
      fields: [
        {
          name: 'price',
          label: 'Price UK (GBP)',
          type: 'number',
          required: true,
          min: 0,
          admin: { step: 0.01 },
        },
        {
          name: 'priceEUR',
          label: 'Price EU (EUR)',
          type: 'number',
          min: 0,
          admin: { step: 0.01, description: 'Leave empty to not sell this product in the EU' },
        },
      ],
    },
    {
      name: 'images',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      admin: { description: 'Optional. When empty, the front of the first variant box is shown.' },
    },
    {
      name: 'variants',
      label: 'Variants (colour, volume & strength)',
      type: 'array',
      labels: { singular: 'Variant', plural: 'Variants' },
      admin: {
        description:
          'One row per box. The customer picks one on the product page, and the order shows exactly which box to pack. Leave empty for a product without variants.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', required: true, admin: { placeholder: 'e.g. Gold' } },
            {
              name: 'strength',
              label: 'Volume',
              type: 'text',
              admin: { placeholder: 'e.g. 12 ml', description: 'Shown next to the colour' },
            },
            {
              name: 'color',
              label: 'Colour code',
              type: 'text',
              required: true,
              admin: { placeholder: '#d9b45e', description: 'Colour of the dot customers click' },
              validate: (value: string | null | undefined) =>
                /^#[0-9a-f]{6}$/i.test(value ?? '') || 'Use a colour code like #d9b45e',
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'price',
              label: 'Price UK (GBP)',
              type: 'number',
              min: 0,
              admin: { step: 0.01, description: 'Leave empty to use the product price' },
            },
            {
              name: 'priceEUR',
              label: 'Price EU (EUR)',
              type: 'number',
              min: 0,
              admin: { step: 0.01, description: 'Leave empty to use the product price' },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'front', label: 'Box, front', type: 'upload', relationTo: 'media' },
            { name: 'back', label: 'Box, back', type: 'upload', relationTo: 'media' },
          ],
        },
        {
          name: 'photo',
          label: 'Bottle + box photo',
          type: 'upload',
          relationTo: 'media',
          admin: {
            description:
              'Shown first in the product gallery and on the colour card. Best on a dark background, portrait (4:5).',
          },
        },
        {
          name: 'gallery',
          label: 'More photos',
          type: 'upload',
          relationTo: 'media',
          hasMany: true,
          admin: {
            description:
              'Optional. Shown in the product gallery after the main photo, before the box front and back. Portrait (4:5) works best.',
          },
        },
        {
          name: 'showBoxSides',
          label: 'Show the box front and back in the gallery',
          type: 'checkbox',
          defaultValue: true,
          admin: {
            description:
              'Untick when "More photos" already shows the box. The box front is still used at checkout and for Google.',
          },
        },
        {
          name: 'paymentLink',
          label: 'Stripe payment link',
          type: 'text',
          admin: {
            placeholder: 'https://buy.stripe.com/...',
            description:
              'When set, customers pay this colour through this Stripe link (one per order, price in GBP, no first-order discount). The order waits as "Awaiting payment": set it to Paid once Stripe confirms the payment. Leave empty to use the normal payment.',
          },
          validate: (value: unknown) =>
            !value || /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/.test(String(value))
              ? true
              : 'Paste the full Stripe link, e.g. https://buy.stripe.com/abc123',
        },
        {
          type: 'row',
          fields: [
            {
              name: 'level',
              type: 'text',
              admin: {
                placeholder: 'e.g. Intense',
                description: 'Short name shown on the collection card',
              },
            },
            {
              name: 'description',
              type: 'textarea',
              admin: { description: 'One or two sentences for the collection card' },
            },
          ],
        },
        { name: 'active', label: 'For sale', type: 'checkbox', defaultValue: true },
      ],
    },
    {
      name: 'sizes',
      type: 'array',
      labels: { singular: 'Size', plural: 'Sizes' },
      admin: {
        description:
          'Optional, e.g. 6 ml and 12 ml. Put the smallest size first. When sizes are set, their prices replace the product and variant prices.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, admin: { placeholder: 'e.g. 12 ml' } },
            {
              name: 'price',
              label: 'Price UK (GBP)',
              type: 'number',
              required: true,
              min: 0,
              admin: { step: 0.01 },
            },
            {
              name: 'priceEUR',
              label: 'Price EU (EUR)',
              type: 'number',
              min: 0,
              admin: { step: 0.01 },
            },
          ],
        },
        {
          name: 'firstOrderDeal',
          label: 'First-order offer: a customer’s first order pays the price of the first size',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description:
              'Turn the offer on or off for everyone in Shop settings → First-order offer',
          },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Product details (shown on the product page)',
      fields: [
        { name: 'size', type: 'text', admin: { placeholder: 'e.g. 20 ml · approx. 100 sprays' } },
        {
          name: 'highlights',
          type: 'array',
          admin: { description: 'Short selling points, one per line' },
          fields: [{ name: 'text', type: 'text', required: true }],
        },
        { name: 'howToUse', label: 'How to use', type: 'textarea' },
        { name: 'ingredients', type: 'textarea' },
        { name: 'warnings', label: 'Warnings', type: 'textarea' },
      ],
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.name) {
          data.slug = String(data.name)
            .toLowerCase()
            .normalize('NFKD')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')
        }
        return data
      },
    ],
  },
}
