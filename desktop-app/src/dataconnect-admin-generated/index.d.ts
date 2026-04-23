import { ConnectorConfig, DataConnect, OperationOptions, ExecuteOperationResponse } from 'firebase-admin/data-connect';

export const connectorConfig: ConnectorConfig;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;


export interface CreateCustomerData {
  customer_insert: Customer_Key;
}

export interface CreateCustomerVariables {
  firstName: string;
  lastName: string;
  createdAt: TimestampString;
  email?: string | null;
  address?: string | null;
  companyName?: string | null;
  phone?: string | null;
}

export interface Customer_Key {
  id: UUIDString;
  __typename?: 'Customer_Key';
}

export interface Employee_Key {
  id: UUIDString;
  __typename?: 'Employee_Key';
}

export interface ListOrdersForCustomerData {
  orders: ({
    id: UUIDString;
    orderDate: DateString;
    totalAmount: number;
    status: string;
  } & Order_Key)[];
}

export interface ListOrdersForCustomerVariables {
  customerId: UUIDString;
}

export interface ListProductsData {
  products: ({
    id: UUIDString;
    name: string;
    price: number;
    description?: string | null;
  } & Product_Key)[];
}

export interface OrderItem_Key {
  id: UUIDString;
  __typename?: 'OrderItem_Key';
}

export interface Order_Key {
  id: UUIDString;
  __typename?: 'Order_Key';
}

export interface Product_Key {
  id: UUIDString;
  __typename?: 'Product_Key';
}

export interface UpdateProductStockData {
  product_update?: Product_Key | null;
}

export interface UpdateProductStockVariables {
  id: UUIDString;
  stockQuantity: number;
}

/** Generated Node Admin SDK operation action function for the 'CreateCustomer' Mutation. Allow users to execute without passing in DataConnect. */
export function createCustomer(dc: DataConnect, vars: CreateCustomerVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateCustomerData>>;
/** Generated Node Admin SDK operation action function for the 'CreateCustomer' Mutation. Allow users to pass in custom DataConnect instances. */
export function createCustomer(vars: CreateCustomerVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateCustomerData>>;

/** Generated Node Admin SDK operation action function for the 'ListProducts' Query. Allow users to execute without passing in DataConnect. */
export function listProducts(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListProductsData>>;
/** Generated Node Admin SDK operation action function for the 'ListProducts' Query. Allow users to pass in custom DataConnect instances. */
export function listProducts(options?: OperationOptions): Promise<ExecuteOperationResponse<ListProductsData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateProductStock' Mutation. Allow users to execute without passing in DataConnect. */
export function updateProductStock(dc: DataConnect, vars: UpdateProductStockVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateProductStockData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateProductStock' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateProductStock(vars: UpdateProductStockVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateProductStockData>>;

/** Generated Node Admin SDK operation action function for the 'ListOrdersForCustomer' Query. Allow users to execute without passing in DataConnect. */
export function listOrdersForCustomer(dc: DataConnect, vars: ListOrdersForCustomerVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ListOrdersForCustomerData>>;
/** Generated Node Admin SDK operation action function for the 'ListOrdersForCustomer' Query. Allow users to pass in custom DataConnect instances. */
export function listOrdersForCustomer(vars: ListOrdersForCustomerVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ListOrdersForCustomerData>>;

