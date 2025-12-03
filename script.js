function calculateSubnet() {
    const ipAddress = document.getElementById("ipAddress").value.trim();
    const subnetMask = document.getElementById("subnetMask").value;

    if (!validateIP(ipAddress)) {
        showError("Please enter a valid IP address (0-255 in each octet).");
        return;
    }

    const ipParts = ipAddress.split('.').map(part => parseInt(part));
    const maskParts = subnetMask.split('.').map(part => parseInt(part));

    const networkAddressParts = ipParts.map((part, index) => part & maskParts[index]);
    const broadcastAddressParts = ipParts.map((part, index) => part | (~maskParts[index] & 255));

    const networkAddress = networkAddressParts.join('.');
    const broadcastAddress = broadcastAddressParts.join('.');

    const cidr = subnetMaskToCIDR(subnetMask);
    const totalHosts = Math.pow(2, 32 - cidr);
    const usableHosts = Math.max(0, totalHosts - 2);
    
    // Calculate correct first and last usable IP addresses
    let firstUsableIP, lastUsableIP;
    
    if (cidr === 32) {
        // /32 - Single host
        firstUsableIP = networkAddress;
        lastUsableIP = networkAddress;
    } else if (cidr === 31) {
        // /31 - Point-to-point (RFC 3021)
        firstUsableIP = networkAddress;
        lastUsableIP = broadcastAddress;
    } else {
        // Standard subnets - first IP is network+1, last IP is broadcast-1
        const firstParts = [...networkAddressParts];
        const lastParts = [...broadcastAddressParts];
        
        // Increment first usable IP
        let carryOver = 1;
        for (let i = 3; i >= 0 && carryOver; i--) {
            firstParts[i] += carryOver;
            if (firstParts[i] > 255) {
                firstParts[i] = 0;
                carryOver = 1;
            } else {
                carryOver = 0;
            }
        }
        firstUsableIP = firstParts.join('.');
        
        // Decrement last usable IP
        carryOver = 1;
        for (let i = 3; i >= 0 && carryOver; i--) {
            lastParts[i] -= carryOver;
            if (lastParts[i] < 0) {
                lastParts[i] = 255;
                carryOver = 1;
            } else {
                carryOver = 0;
            }
        }
        lastUsableIP = lastParts.join('.');
    }

    const usableIPRange = `${firstUsableIP} - ${lastUsableIP}`;

    // Calculate additional features
    const subnetMaskBinary = subnetMaskToBinary(subnetMask);
    const ipClass = calculateIPClass(ipParts[0]);
    const wildcardMask = calculateWildcardMask(subnetMask);
    const ipType = calculateIPType(ipParts);

    // Update results with animation
    updateResult("cidr", `CIDR Notation: /${cidr}`);
    updateResult("networkAddress", `Network Address: ${networkAddress}`);
    updateResult("broadcastAddress", `Broadcast Address: ${broadcastAddress}`);
    updateResult("usableIPRange", `Usable IP Range: ${usableIPRange}`);
    updateResult("totalHosts", `Total Hosts: ${formatNumber(totalHosts)}`);
    updateResult("usableHosts", `Usable Hosts: ${formatNumber(usableHosts)}`);
    updateResult("subnetMaskBinary", `Binary Subnet Mask: ${subnetMaskBinary}`);
    updateResult("ipClass", `IP Class: ${ipClass}`);
    updateResult("wildcardMask", `Wildcard Mask: ${wildcardMask}`);
    updateResult("ipType", `IP Type: ${ipType}`);
    
    // Show results section
    document.getElementById("results").style.display = "block";
}

function updateResult(id, text) {
    const element = document.getElementById(id);
    element.style.animation = "none";
    setTimeout(() => {
        element.textContent = text;
        element.style.animation = "slideInResult 0.6s ease-out forwards";
    }, 10);
}

function formatNumber(num) {
    return num.toLocaleString();
}

function showError(message) {
    const resultsDiv = document.getElementById("results");
    resultsDiv.innerHTML = `<h3 style="color: #ff6b6b;">Error: ${message}</h3>`;
    resultsDiv.style.display = "block";
}

function validateIP(ip) {
    ip = ip.trim();
    const parts = ip.split('.');
    if (parts.length !== 4) return false;
    return parts.every(part => {
        const trimmedPart = part.trim();
        if (trimmedPart === '' || trimmedPart.length === 0) return false;
        const num = parseInt(trimmedPart);
        return !isNaN(num) && num >= 0 && num <= 255;
    });
}

function subnetMaskToCIDR(mask) {
    return mask.split('.').reduce((cidr, octet) => cidr + (parseInt(octet).toString(2).match(/1/g) || []).length, 0);
}

function subnetMaskToBinary(mask) {
    return mask.split('.').map(part => parseInt(part).toString(2).padStart(8, '0')).join('.');
}

function calculateIPClass(firstOctet) {
    if (firstOctet >= 1 && firstOctet <= 126) {
        return 'A';
    } else if (firstOctet >= 128 && firstOctet <= 191) {
        return 'B';
    } else if (firstOctet >= 192 && firstOctet <= 223) {
        return 'C';
    } else if (firstOctet >= 224 && firstOctet <= 239) {
        return 'D (Multicast)';
    } else {
        return 'E (Reserved)';
    }
}

function calculateWildcardMask(subnetMask) {
    const maskParts = subnetMask.split('.').map(part => parseInt(part));
    const wildcardParts = maskParts.map(part => 255 - part);
    return wildcardParts.join('.');
}

function calculateIPType(ipParts) {
    const privateRanges = [
        { start: [10, 0, 0, 0], end: [10, 255, 255, 255] },
        { start: [172, 16, 0, 0], end: [172, 31, 255, 255] },
        { start: [192, 168, 0, 0], end: [192, 168, 255, 255] }
    ];

    for (const range of privateRanges) {
        const inRange = ipParts.every((part, index) => part >= range.start[index] && part <= range.end[index]);
        if (inRange) {
            return 'Private';
        }
    }
    return 'Public';
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('subnetForm');
    const ipInput = document.getElementById('ipAddress');
    const calculateBtn = form.querySelector('button[type="button"]');
    
    // Allow Enter key to calculate
    ipInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            calculateSubnet();
        }
    });
    
    // Initialize example on load
    document.getElementById('results').style.display = "none";
});
