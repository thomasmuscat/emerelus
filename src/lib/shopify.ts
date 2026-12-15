const STORE_DOMAIN = import.meta.env.VITE_SHOPIFY_STORE_DOMAIN;
const ACCESS_TOKEN = import.meta.env.VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN;
const API_VERSION = import.meta.env.VITE_SHOPIFY_API_VERSION || '2026-10';

export const isShopifyConfigured = Boolean(STORE_DOMAIN && ACCESS_TOKEN);

const ENDPOINT = `https://${STORE_DOMAIN}/api/${API_VERSION}/graphql.json`;

async function shopifyFetch<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': ACCESS_TOKEN,
      },
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw new Error('Impossible de joindre la boutique. Vérifiez votre connexion internet.');
  }
  if (!response.ok) {
    throw new Error(`La boutique n'a pas répondu (erreur ${response.status}).`);
  }
  const body = await response.json();
  if (body.errors?.length) {
    throw new Error(body.errors[0].message ?? 'La boutique a renvoyé une erreur.');
  }
  if (!body.data) {
    throw new Error('La boutique a renvoyé une réponse inattendue.');
  }
  return body.data as T;
}

function toNodes(connection: any): any[] {
  return connection?.edges?.map((edge: any) => edge.node) ?? [];
}

export type Money = { amount: string; currencyCode: string };

export type ProductImage = { url: string; altText: string | null };

export type ProductVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  price: Money;
};

export type ShopProduct = {
  id: string;
  title: string;
  handle: string;
  description: string;
  availableForSale: boolean;
  productType: string;
  tags: string[];
  price: Money;
  featuredImage: ProductImage | null;
  variants: ProductVariant[];
};

export type ProductDetail = ShopProduct & {
  descriptionHtml: string;
  images: ProductImage[];
  options: { name: string; values: string[] }[];
};

export type CollectionSummary = {
  id: string;
  title: string;
  handle: string;
  description: string;
  productCount: number;
  image: ProductImage | null;
  productHandles: string[];
};

export type CartLineData = {
  id: string;
  quantity: number;
  productTitle: string;
  variantTitle: string | null;
  unitPrice: Money;
  lineTotal: Money;
  image: ProductImage | null;
  productHandle: string;
  merchandiseId: string;
};

export type CartData = {
  id: string;
  checkoutUrl: string;
  subtotal: Money;
  totalQuantity: number;
  lines: CartLineData[];
};

export function formatMoney(money: Money): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: money.currencyCode,
  }).format(Number(money.amount));
}

export function firstAvailableVariantId(product: ShopProduct): string | null {
  const variant = product.variants.find((candidate) => candidate.availableForSale);
  return variant?.id ?? null;
}

const PRODUCT_FIELDS = `
  id
  title
  handle
  description
  availableForSale
  productType
  tags
  priceRange { minVariantPrice { amount currencyCode } }
  featuredImage { url(transform: { maxWidth: 900 }) altText }
  variants(first: 50) {
    edges { node { id title availableForSale price { amount currencyCode } } }
  }
`;

const PRODUCT_DETAIL_FIELDS = `
  ${PRODUCT_FIELDS}
  descriptionHtml
  images(first: 12) { edges { node { url(transform: { maxWidth: 1600 }) altText } } }
  options { name values }
`;

function normalizeProduct(node: any): ShopProduct {
  return {
    id: node.id,
    title: node.title,
    handle: node.handle,
    description: node.description ?? '',
    availableForSale: Boolean(node.availableForSale),
    productType: node.productType ?? '',
    tags: node.tags ?? [],
    price: node.priceRange.minVariantPrice,
    featuredImage: node.featuredImage
      ? { url: node.featuredImage.url, altText: node.featuredImage.altText }
      : null,
    variants: toNodes(node.variants).map((variant: any) => ({
      id: variant.id,
      title: variant.title,
      availableForSale: Boolean(variant.availableForSale),
      price: variant.price,
    })),
  };
}

export async function getProducts(first = 50): Promise<ShopProduct[]> {
  const data = await shopifyFetch<{ products: { edges: { node: any }[] } }>(
    `query GetProducts($first: Int!) {
      products(first: $first, sortKey: CREATED_AT, reverse: true) {
        edges { node { ${PRODUCT_FIELDS} } }
      }
    }`,
    { first },
  );
  return toNodes(data.products).map(normalizeProduct);
}

export async function getCollections(): Promise<CollectionSummary[]> {
  const data = await shopifyFetch<any>(
    `query GetCollections {
      collections(first: 25) {
        edges { node {
          id title handle description
          image { url(transform: { maxWidth: 900 }) altText }
          products(first: 100) { edges { node { id handle featuredImage { url(transform: { maxWidth: 900 }) altText } } } }
        } }
      }
    }`,
  );
  return toNodes(data.collections).map((node) => {
    const collectionProducts = toNodes(node.products);
    const collectionImage = node.image?.url
      ? { url: node.image.url, altText: node.image.altText }
      : collectionProducts[0]?.featuredImage
        ? { url: collectionProducts[0].featuredImage.url, altText: collectionProducts[0].featuredImage.altText }
        : null;
    return {
      id: node.id,
      title: node.title,
      handle: node.handle,
      description: node.description ?? '',
      productCount: collectionProducts.length,
      image: collectionImage,
      productHandles: collectionProducts.map((product: any) => product.handle),
    };
  });
}

export async function getCollection(handle: string, first = 50): Promise<{ collection: CollectionSummary; products: ShopProduct[] } | null> {
  const data = await shopifyFetch<{ collection: any }>(
    `query GetCollection($handle: String!, $first: Int!) {
      collection(handle: $handle) {
        id title handle description
        products(first: $first, sortKey: COLLECTION_DEFAULT, reverse: true) {
          edges { node { ${PRODUCT_FIELDS} } }
        }
      }
    }`,
    { handle, first },
  );
  if (!data.collection) return null;
  const collectionProducts = toNodes(data.collection.products);
  const firstCollectionImage = collectionProducts[0]?.featuredImage ?? null;
  return {
    collection: {
      id: data.collection.id,
      title: data.collection.title,
      handle: data.collection.handle,
      description: data.collection.description ?? '',
      productCount: collectionProducts.length,
      image: firstCollectionImage
        ? { url: firstCollectionImage.url, altText: firstCollectionImage.altText }
        : null,
      productHandles: collectionProducts.map((product: any) => product.handle),
    },
    products: collectionProducts.map(normalizeProduct),
  };
}

export async function getProduct(handle: string): Promise<ProductDetail | null> {
  const data = await shopifyFetch<{ product: any }>(
    `query GetProduct($handle: String!) {
      product(handle: $handle) {
        ${PRODUCT_DETAIL_FIELDS}
      }
    }`,
    { handle },
  );
  if (!data.product) return null;
  return {
    ...normalizeProduct(data.product),
    descriptionHtml: data.product.descriptionHtml ?? '',
    images: toNodes(data.product.images).map((image: any) => ({
      url: image.url,
      altText: image.altText,
    })),
    options: (data.product.options ?? []).map((option: any) => ({
      name: option.name,
      values: option.values ?? [],
    })),
  };
}

const CART_FIELDS = `
  id
  checkoutUrl
  totalQuantity
  cost { subtotalAmount { amount currencyCode } }
  lines(first: 100) {
    edges { node {
      id
      quantity
      cost { totalAmount { amount currencyCode } }
      merchandise { ... on ProductVariant {
        id
        title
        price { amount currencyCode }
        product { title handle featuredImage { url(transform: { maxWidth: 300 }) altText } }
      } }
    } }
  }
`;

function normalizeCart(cart: any): CartData {
  return {
    id: cart.id,
    checkoutUrl: cart.checkoutUrl,
    totalQuantity: cart.totalQuantity ?? 0,
    subtotal: cart.cost?.subtotalAmount ?? { amount: '0', currencyCode: 'EUR' },
    lines: toNodes(cart.lines).map((line: any) => ({
      id: line.id,
      quantity: line.quantity,
      productTitle: line.merchandise?.product?.title ?? 'Création',
      variantTitle: line.merchandise?.title === 'Default Title' ? null : line.merchandise?.title ?? null,
      unitPrice: line.merchandise?.price ?? { amount: '0', currencyCode: 'EUR' },
      lineTotal: line.cost?.totalAmount ?? { amount: '0', currencyCode: 'EUR' },
      image: line.merchandise?.product?.featuredImage
        ? {
            url: line.merchandise.product.featuredImage.url,
            altText: line.merchandise.product.featuredImage.altText,
          }
        : null,
      productHandle: line.merchandise?.product?.handle ?? '',
      merchandiseId: line.merchandise?.id ?? '',
    })),
  };
}

function throwUserErrors(errors: any[]): void {
  const first = errors?.[0];
  if (first) {
    throw new Error(first.message ?? 'L’action a échoué. Merci de réessayer.');
  }
}

async function cartFromResponse(data: any): Promise<CartData> {
  throwUserErrors(data.cartCreate?.userErrors ?? data.cartLinesAdd?.userErrors ?? data.cartLinesUpdate?.userErrors ?? data.cartLinesRemove?.userErrors);
  const cart = data.cartCreate?.cart ?? data.cartLinesAdd?.cart ?? data.cartLinesUpdate?.cart ?? data.cartLinesRemove?.cart;
  if (!cart) throw new Error('Le panier n’a pas pu être mis à jour.');
  return normalizeCart(cart);
}

export async function createCart(merchandiseId: string, quantity: number): Promise<CartData> {
  const data = await shopifyFetch(
    `mutation CartCreate($merchandiseId: ID!, $quantity: Int!) {
      cartCreate(input: { lines: [{ merchandiseId: $merchandiseId, quantity: $quantity }] }) {
        cart { ${CART_FIELDS} }
        userErrors { field message }
      }
    }`,
    { merchandiseId, quantity },
  );
  return cartFromResponse(data);
}

export async function fetchCart(cartId: string): Promise<CartData | null> {
  const data = await shopifyFetch<{ cart: any }>(
    `query GetCart($cartId: ID!) {
      cart(id: $cartId) { ${CART_FIELDS} }
    }`,
    { cartId },
  );
  if (!data.cart) return null;
  return normalizeCart(data.cart);
}

export async function addCartLines(cartId: string, lines: { merchandiseId: string; quantity: number }[]): Promise<CartData> {
  const data = await shopifyFetch(
    `mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart { ${CART_FIELDS} }
        userErrors { field message }
      }
    }`,
    { cartId, lines },
  );
  return cartFromResponse(data);
}

export async function updateCartLine(cartId: string, lineId: string, quantity: number): Promise<CartData> {
  const data = await shopifyFetch(
    `mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) {
        cart { ${CART_FIELDS} }
        userErrors { field message }
      }
    }`,
    { cartId, lines: [{ id: lineId, quantity }] },
  );
  return cartFromResponse(data);
}

export async function removeCartLine(cartId: string, lineId: string): Promise<CartData> {
  const data = await shopifyFetch(
    `mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart { ${CART_FIELDS} }
        userErrors { field message }
      }
    }`,
    { cartId, lineIds: [lineId] },
  );
  return cartFromResponse(data);
}
