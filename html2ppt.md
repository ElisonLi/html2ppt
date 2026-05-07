该应用是html转ppt，主要要求如下：
1.应用以Web形式进行应用
2.需要能够将上传的HTML转化为PPT文档
3.需要在上传的HTML文档内通过<script>标签引入文件夹内的dom-to-pptx.js
4.需要在上传的HTML文档内添加以下代码
<button onclick="exportPPT()">导出 PPT</button> 
<script src="./dom-to-pptx.js"></script>
<script> 
  async function exportPPT() { 
    await domToPptx.exportToPptx(".slide-container", { fileName: "测试演示.pptx", author: "测试用户" }); } 
</script>
5.对于<button onclick="exportPPT()">导出 PPT</button>该代码可以通过点击应用中的转化进行实现
6.可以上传40个HTML页面，并且转化成单独的40个PPT文档，每个HTML页面对应一个PPT文档，命名方式为“序号”，例如“01”，加ppt文档后缀 