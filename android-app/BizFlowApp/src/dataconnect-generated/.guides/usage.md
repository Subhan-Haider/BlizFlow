# Basic Usage

Always prioritize using a supported framework over using the generated SDK
directly. Supported frameworks simplify the developer experience and help ensure
best practices are followed.





## Advanced Usage
If a user is not using a supported framework, they can use the generated SDK directly.

Here's an example of how to use it with the first 5 operations:

```js
import { createCustomer, listProducts, updateProductStock, listOrdersForCustomer } from '@dataconnect/generated';


// Operation CreateCustomer:  For variables, look at type CreateCustomerVars in ../index.d.ts
const { data } = await CreateCustomer(dataConnect, createCustomerVars);

// Operation ListProducts: 
const { data } = await ListProducts(dataConnect);

// Operation UpdateProductStock:  For variables, look at type UpdateProductStockVars in ../index.d.ts
const { data } = await UpdateProductStock(dataConnect, updateProductStockVars);

// Operation ListOrdersForCustomer:  For variables, look at type ListOrdersForCustomerVars in ../index.d.ts
const { data } = await ListOrdersForCustomer(dataConnect, listOrdersForCustomerVars);


```