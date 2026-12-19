// GPT案（lab.html の「GPT案」ボタン）。このファイルだけを書き換えて比較する。
// w は製品画面（index.html?rowEditA10=1）の window。幅700px未満では呼ばれない。
// 出発点は案25。layout25(w) を呼んで上書きしてもよいし、呼ばずに layout19 などから組み直してもよい。
window.layoutGPT = function layoutGPT(w) {
  layout25(w);
};
