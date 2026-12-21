const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {PRODUCTS}=require('./data'),{search}=require('./product-search');
test('tea search matches product type rather than substrings, place names or advertising descriptions',()=>{
 const result=search(PRODUCTS,'trà');assert(result.length>0);assert.deepEqual(result.map(p=>p.id),search(PRODUCTS,'tra').map(p=>p.id));
 for(const id of [425,464])assert(!result.some(p=>p.id===id));
 assert(result.some(p=>p.id===341));assert(result.some(p=>p.id===465));
 const fake={id:999,name:'Bánh tráng',nameEn:'Rice paper',region:'Đồng Nai',category:'snack',desc:'Dùng cùng trà',tag:'chè ngon'};assert.equal(search([fake],'trà').length,0);
});
test('search combines product, province, budget and stars without returning unrelated items',()=>{
 const result=search(PRODUCTS,'trà Hà Giang');assert(result.length>0);assert(result.every(p=>p.region==='Hà Giang'));assert(result.some(p=>p.id===341));
 assert.deepEqual(search(PRODUCTS,'Hà Giang trà').map(p=>p.id),result.map(p=>p.id));assert(!search(PRODUCTS,'Cao Bằng trà').some(p=>p.id===425));
 const budget=search(PRODUCTS,'trà dưới 200k 5 sao');assert(budget.length>0);assert(budget.every(p=>p.price<=200000&&p.stars>=5));assert(!budget.some(p=>p.id===425));
 assert.equal(search(PRODUCTS,'bưởi Tân Triều').length,0);assert.equal(search(PRODUCTS,'sản phẩm không tồn tại abcxyz').length,0);
});
test('product codes and group prefixes match canonical products, with stable catalogue order for ties',()=>{
 assert.deepEqual(search(PRODUCTS,'td00336').map(p=>p.id),[336]);assert(search(PRODUCTS,'TD').every(p=>p.productCode.startsWith('TD')));
 assert(search(PRODUCTS,'bánh tráng').every(p=>/Bánh tráng/i.test(p.name)));assert(search(PRODUCTS,'mật ong').every(p=>/Mật ong/i.test(p.name)));
 assert.deepEqual(search(PRODUCTS,''),PRODUCTS);
});
test('producer search only matches explicitly supplied producer fields',()=>{
 const item={id:999,name:'Trà mẫu',nameEn:'Sample tea',productCode:'TD00999',region:'Hà Nội',category:'tea',producerName:'Hợp tác xã Trà Xanh'};
 assert.deepEqual(search([item],'hợp tác xã trà xanh'),[item]);
 assert.deepEqual(search([{...item,producerName:undefined}],'hợp tác xã trà xanh'),[]);
});
test('province aliases are removed only after exact registry resolution, including mixed product searches',()=>{
 const hcm=search(PRODUCTS,'cà phê TP HCM'),canonical=search(PRODUCTS,'cà phê Thành phố Hồ Chí Minh');
 assert.deepEqual(hcm.map(product=>product.id),[532]);
 assert.deepEqual(hcm.map(product=>product.id),canonical.map(product=>product.id));
 assert.deepEqual(search(PRODUCTS,'sản phẩm không tồn tại ở TP HCM'),[]);
});
test('both storefront pages use the same search and do not broaden a failed search outside active filters',()=>{
 for(const file of ['index.html','index_2.html']){
  const html=fs.readFileSync(file,'utf8'),start=html.indexOf('        function filterProductsGlobal('),end=html.indexOf('        // Lắng nghe',start),source=html.slice(start,end);assert(source.includes('filterModule.filterProducts(products'));assert(html.includes('catalogScope:getCatalogRequestScope()'));assert(html.includes('src="product-search.js'));assert(html.includes('src="catalog-filters.js'));
  let rows;const element=()=>({value:'',classList:{add(){},remove(){}}});
  const registry=require('./nationwide-config'),hanoi=registry.resolveProvince('Hà Nội');
  const context={window:{OCOPProductSearch:{search},OCOPCatalogFilters:require('./catalog-filters'),OCOPProvinceRegistry:registry},products:PRODUCTS,document:{getElementById:()=>element()},productSearchTimer:null,clearTimeout(){},selectedProvince:{id:hanoi.provinceId,name:hanoi.province.canonicalName},currentCategory:'gift',currentMacroRegion:null,currentRegionId:null,currentShopeeStarFilter:'all',currentSortMode:'default',currentLanguage:'vi',renderProducts:value=>{rows=value;},updateProvinceSelectionStatus(){},productMatchesMacroRegion:()=>false};
  context.getProvinceRegistry=()=>context.window.OCOPProvinceRegistry;
  vm.runInNewContext(source,context);context.filterProductsGlobal('trà Hà Giang');assert.equal(rows.length,0);
  context.selectedProvince=null;context.currentMacroRegion='nam';context.window.OCOPProvinceRegistry=null;context.filterProductsGlobal('');assert.equal(rows.length,0);
 }
});
