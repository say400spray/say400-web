import * as migration_20261106_100555_initial from './20261106_100555_initial';
import * as migration_20261123_141754_variant_photo from './20261123_141754_variant_photo';
import * as migration_20261123_201610_variant_gallery from './20261123_201610_variant_gallery';
import * as migration_20261124_100215_variant_box_sides from './20261124_100215_variant_box_sides';
import * as migration_20261130_083306_company_social from './20261130_083306_company_social';
import * as migration_20261130_135900_order_ad_tracking from './20261130_135900_order_ad_tracking';
import * as migration_20261203_122019_variant_payment_link from './20261203_122019_variant_payment_link';

export const migrations = [
  {
    up: migration_20261106_100555_initial.up,
    down: migration_20261106_100555_initial.down,
    name: '20261106_100555_initial',
  },
  {
    up: migration_20261123_141754_variant_photo.up,
    down: migration_20261123_141754_variant_photo.down,
    name: '20261123_141754_variant_photo',
  },
  {
    up: migration_20261123_201610_variant_gallery.up,
    down: migration_20261123_201610_variant_gallery.down,
    name: '20261123_201610_variant_gallery',
  },
  {
    up: migration_20261124_100215_variant_box_sides.up,
    down: migration_20261124_100215_variant_box_sides.down,
    name: '20261124_100215_variant_box_sides',
  },
  {
    up: migration_20261130_083306_company_social.up,
    down: migration_20261130_083306_company_social.down,
    name: '20261130_083306_company_social',
  },
  {
    up: migration_20261130_135900_order_ad_tracking.up,
    down: migration_20261130_135900_order_ad_tracking.down,
    name: '20261130_135900_order_ad_tracking',
  },
  {
    up: migration_20261203_122019_variant_payment_link.up,
    down: migration_20261203_122019_variant_payment_link.down,
    name: '20261203_122019_variant_payment_link'
  },
];
