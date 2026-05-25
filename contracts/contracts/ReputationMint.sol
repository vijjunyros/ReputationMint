// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ReputationMint {
    struct ReputationToken {
        address holder;
        string category;
        uint256 score;
        string evidence;
        address issuer;
        uint256 issuedAt;
    }

    ReputationToken[] public tokens;
    mapping(address => uint256[]) private myTokens;
    mapping(address => mapping(string => uint256)) public categoryScore;
    mapping(address => uint256) public totalScore;
    address[] public holderList;
    mapping(address => bool) public isHolder;

    function mint(address to, string calldata category, uint256 score, string calldata evidence) external {
        require(score > 0, "Score required");
        uint256 id = tokens.length;
        tokens.push(ReputationToken(to, category, score, evidence, msg.sender, block.timestamp));
        myTokens[to].push(id);
        categoryScore[to][category] += score;
        totalScore[to] += score;
        if (!isHolder[to]) {
            isHolder[to] = true;
            holderList.push(to);
        }
    }

    function getToken(uint256 id) external view returns (ReputationToken memory) { return tokens[id]; }
    function getMyTokens() external view returns (uint256[] memory) { return myTokens[msg.sender]; }
    function getTokensFor(address addr) external view returns (uint256[] memory) { return myTokens[addr]; }
    function getLeaders(uint256 count) external view returns (address[] memory addrs, uint256[] memory scores) {
        uint256 total = holderList.length;
        uint256 n = count > total ? total : count;
        addrs = new address[](n);
        scores = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            addrs[i] = holderList[i];
            scores[i] = totalScore[holderList[i]];
        }
    }
    function totalTokens() external view returns (uint256) { return tokens.length; }
}
